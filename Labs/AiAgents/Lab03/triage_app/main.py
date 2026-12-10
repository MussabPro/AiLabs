"""
Main application for the modular AI Email Triage Agent.

Orchestrates:
1. Fetching unread/new emails via Gmail API (or demo dataset)
2. Normalizing email content
3. Categorizing via categorizer.py (keywords + local Ollama)
4. Drafting contextual replies via reply_writer.py (local Ollama)
5. Human-in-the-loop approval & sending via email_sender.py (Gmail API)
6. Recording processed email IDs to prevent duplicates
"""

from __future__ import annotations

import argparse
import json
import logging
import os
from typing import Any, Callable

from dotenv import load_dotenv

from categorizer import categorize_email
from email_sender import is_auto_send_enabled, send_reply
from gmail_client import fetch_inbox_emails, get_gmail_service, mark_email_processed
from reply_writer import write_reply

load_dotenv()

logging.basicConfig(
    level=getattr(logging, os.getenv("LOG_LEVEL", "INFO").upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("email_triage_main")

DEMO_EMAILS: list[dict[str, Any]] = [
    {
        "id": "demo-001",
        "thread_id": "thread-001",
        "sender": "Prof. Jones <prof.jones@university.edu>",
        "recipient": "student@university.edu",
        "subject": "URGENT: Submit your AI project report by midnight tonight",
        "timestamp": "Thu, 10 Dec 2026 09:15:00 +0500",
        "message_id_header": "<demo-001@university.edu>",
        "references": "",
        "body": "Hi, this is a critical deadline reminder. Please upload your final AI Lab 03 report and code repository link before 11:59 PM tonight. Let me know if you have any blockers.",
    },
    {
        "id": "demo-002",
        "thread_id": "thread-002",
        "sender": "Prize Central <noreply@prizecentral.com>",
        "recipient": "student@university.edu",
        "subject": "Congratulations! You have been selected as our winner",
        "timestamp": "Thu, 10 Dec 2026 09:40:00 +0500",
        "message_id_header": "<demo-002@prizecentral.com>",
        "references": "",
        "body": "Click here to claim your free gift! Limited offer expires soon. Earn money fast.",
    },
    {
        "id": "demo-003",
        "thread_id": "thread-003",
        "sender": "Sarah Chen <sarah.chen@clientcorp.com>",
        "recipient": "student@university.edu",
        "subject": "Question about Q1 project timeline and invoice #402",
        "timestamp": "Thu, 10 Dec 2026 10:05:00 +0500",
        "message_id_header": "<demo-003@clientcorp.com>",
        "references": "",
        "body": "Hi, could you confirm whether the Q1 deliverable is still on track for Friday, and let us know when invoice #402 will be finalized?",
    },
    {
        "id": "demo-004",
        "thread_id": "thread-004",
        "sender": "IT Support <support@company.org>",
        "recipient": "student@university.edu",
        "subject": "Ticket #8821: VPN login issue follow-up",
        "timestamp": "Thu, 10 Dec 2026 11:20:00 +0500",
        "message_id_header": "<demo-004@company.org>",
        "references": "",
        "body": "Hello, we reset your VPN token. Please test logging in and reply to confirm if the error is resolved.",
    },
    {
        "id": "demo-005",
        "thread_id": "thread-005",
        "sender": "Alex Rivera <alex.friend@gmail.com>",
        "recipient": "student@university.edu",
        "subject": "Weekend hiking trip - are you in?",
        "timestamp": "Thu, 10 Dec 2026 12:10:00 +0500",
        "message_id_header": "<demo-005@gmail.com>",
        "references": "",
        "body": "Hey! A few of us are going hiking Saturday morning at 8 AM. Want to join us?",
    },
]


def cli_approval_prompt(email_data: dict[str, Any], categorization: dict[str, Any], reply_data: dict[str, Any]) -> bool:
    """Interactive terminal prompt asking the user to approve sending a drafted reply."""
    print("\n" + "=" * 72)
    print(f"FROM     : {email_data.get('sender')}")
    print(f"SUBJECT  : {email_data.get('subject')}")
    print(f"CATEGORY : {categorization.get('category')} | PRIORITY: {categorization.get('priority')}")
    print(f"SUMMARY  : {categorization.get('summary')}")
    print("-" * 72)
    print(f"DRAFT TO : {reply_data.get('recipient')}")
    print(f"SUBJECT  : {reply_data.get('subject')}")
    print(f"WHY      : {reply_data.get('explanation')}")
    print(f"\n{reply_data.get('reply_body')}\n")
    print("=" * 72)
    answer = input("Approve and send this reply? [y/N]: ").strip().lower()
    return answer in {"y", "yes"}


def run_triage_pipeline(
    demo: bool = False,
    max_emails: int = 5,
    query: str | None = None,
    auto_send: bool | None = None,
    interactive: bool = True,
    event_callback: Callable[[str, dict[str, Any]], None] | None = None,
    approval_callback: Callable[[dict[str, Any], dict[str, Any], dict[str, Any]], bool | None] | None = None,
) -> list[dict[str, Any]]:
    """
    Execute the end-to-end AI Email Triage pipeline.

    Returns a list of triage result records (email, categorization, reply, send_result).
    """
    def emit(event_type: str, payload: dict[str, Any]) -> None:
        if event_callback:
            event_callback(event_type, payload)

    service = None
    if demo:
        emit("stage", {"stage": "fetch", "message": "Loading demo inbox emails..."})
        emails = DEMO_EMAILS[:max_emails]
    else:
        emit("stage", {"stage": "auth", "message": "Authenticating with Gmail API..."})
        service = get_gmail_service()
        emit("stage", {"stage": "fetch", "message": "Fetching unread inbox emails..."})
        emails = fetch_inbox_emails(
            service=service,
            query=query,
            max_results=max_emails,
            skip_processed=True,
            on_progress=event_callback,
        )

    emit("emails_loaded", {"count": len(emails)})
    results: list[dict[str, Any]] = []
    effective_auto_send = is_auto_send_enabled() if auto_send is None else auto_send

    for idx, email_item in enumerate(emails, start=1):
        email_id = str(email_item.get("id", f"idx-{idx}"))
        emit("processing_email", {"index": idx, "total": len(emails), "email": email_item})

        # Step 3 & 4: Categorize
        emit("stage", {"stage": "categorize", "email_id": email_id})
        categorization = categorize_email(email_item)
        emit("categorized", {"email_id": email_id, "categorization": categorization})

        # Step 5 & 6: Draft reply
        emit("stage", {"stage": "draft_reply", "email_id": email_id})
        reply_data = write_reply(email_item, categorization)
        emit("reply_drafted", {"email_id": email_id, "reply": reply_data})

        # Step 7 & 8: Approval & Send
        approved: bool | None = None
        if reply_data.get("should_reply", True) and not effective_auto_send:
            if approval_callback is not None:
                approved = approval_callback(email_item, categorization, reply_data)
            elif interactive:
                approved = cli_approval_prompt(email_item, categorization, reply_data)

        emit("stage", {"stage": "send", "email_id": email_id})
        send_result = send_reply(
            reply_data=reply_data,
            service=service,
            approved=approved,
            auto_send=effective_auto_send,
            dry_run=demo,
        )
        emit("send_completed", {"email_id": email_id, "send_result": send_result})

        # Step 9: Record processed ID (only in live mode when processed)
        if not demo and email_id:
            mark_email_processed(email_id)

        results.append(
            {
                "email": email_item,
                "categorization": categorization,
                "reply": reply_data,
                "send_result": send_result,
            }
        )

    emit("pipeline_complete", {"processed": len(results)})
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Modular AI Email Triage Agent")
    parser.add_argument("--demo", action="store_true", help="Run on built-in sample emails without Gmail OAuth.")
    parser.add_argument("--max-emails", type=int, default=int(os.getenv("MAX_EMAILS_PER_RUN", "5")), help="Max emails to process.")
    parser.add_argument("--query", type=str, default=None, help="Gmail search query (default: in:inbox is:unread).")
    parser.add_argument("--auto-send", action="store_true", help="Automatically send replies without interactive approval.")
    parser.add_argument("--non-interactive", action="store_true", help="Do not prompt in terminal; leave unapproved replies pending.")
    parser.add_argument("--json", action="store_true", help="Print full structured JSON summary at the end.")
    args = parser.parse_args()

    results = run_triage_pipeline(
        demo=args.demo,
        max_emails=args.max_emails,
        query=args.query,
        auto_send=True if args.auto_send else None,
        interactive=not args.non_interactive,
    )

    if args.json:
        print(json.dumps(results, indent=2))
    else:
        print(f"\nProcessed {len(results)} email(s).")
        for item in results:
            em = item["email"]
            cat = item["categorization"]
            sr = item["send_result"]
            print(
                f"- [{cat['priority']} | {cat['category']}] {em['subject']} -> {sr['status']}"
            )


if __name__ == "__main__":
    main()
