"""
Email Sending Agent using the Gmail API with human-in-the-loop approval.

Receives a drafted reply dictionary, enforces human approval unless AUTO_SEND
is explicitly enabled, constructs a MIME email preserving thread headers, and
sends it via the Gmail API.
"""

from __future__ import annotations

import base64
import logging
import os
from email.message import EmailMessage
from typing import Any

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


def is_auto_send_enabled() -> bool:
    """Return True only when AUTO_SEND is explicitly enabled via environment."""
    return os.getenv("AUTO_SEND", "false").strip().lower() in {"1", "true", "yes", "on"}


def build_raw_message(reply_data: dict[str, Any]) -> dict[str, Any]:
    """Build a Gmail API message payload with optional thread headers."""
    recipient = str(reply_data.get("recipient") or "").strip()
    subject = str(reply_data.get("subject") or "").strip()
    body = str(reply_data.get("reply_body") or "").strip()

    if not recipient:
        raise ValueError("Cannot send email: recipient is missing.")
    if not body:
        raise ValueError("Cannot send email: reply_body is empty.")

    msg = EmailMessage()
    msg["To"] = recipient
    msg["Subject"] = subject or "(No Subject)"

    in_reply_to = str(reply_data.get("in_reply_to") or "").strip()
    references = str(reply_data.get("references") or "").strip()
    if in_reply_to:
        msg["In-Reply-To"] = in_reply_to
    if references:
        msg["References"] = references

    msg.set_content(body)

    raw_bytes = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")
    payload: dict[str, Any] = {"raw": raw_bytes}

    thread_id = str(reply_data.get("thread_id") or "").strip()
    if thread_id:
        payload["threadId"] = thread_id

    return payload


def send_reply(
    reply_data: dict[str, Any],
    service: Any = None,
    approved: bool | None = None,
    auto_send: bool | None = None,
    dry_run: bool = False,
) -> dict[str, Any]:
    """
    Send a drafted reply via Gmail API after verifying approval.

    Args:
        reply_data: Output dictionary from reply_writer.write_reply().
        service: Authorized Gmail API service instance.
        approved: Explicit human decision (True=send, False=reject, None=check auto_send).
        auto_send: Override for AUTO_SEND env var.
        dry_run: If True, validate and simulate sending without calling Gmail API.
    """
    recipient = str(reply_data.get("recipient") or "")
    subject = str(reply_data.get("subject") or "")
    thread_id = str(reply_data.get("thread_id") or "")

    if reply_data.get("should_reply") is False:
        return {
            "status": "skipped",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Reply skipped (e.g., email classified as Spam).",
        }

    if approved is False:
        return {
            "status": "rejected",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Reply rejected by human reviewer.",
        }

    effective_auto_send = is_auto_send_enabled() if auto_send is None else auto_send
    if approved is not True and not effective_auto_send:
        return {
            "status": "pending_approval",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Human approval required before sending (AUTO_SEND=false).",
        }

    try:
        payload = build_raw_message(reply_data)
    except ValueError as exc:
        logger.error("Invalid reply payload: %s", exc)
        return {
            "status": "failed",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": str(exc),
        }

    if dry_run:
        return {
            "status": "simulated_sent",
            "message_id": f"dryrun-{reply_data.get('email_id', 'msg')}",
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Dry-run mode: email validated and simulated without Gmail API call.",
        }

    if service is None:
        return {
            "status": "failed",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Gmail API service is not initialized.",
        }

    try:
        sent = (
            service.users()
            .messages()
            .send(userId="me", body=payload)
            .execute()
        )
        msg_id = str(sent.get("id") or "")
        sent_thread_id = str(sent.get("threadId") or thread_id)
        logger.info("Sent reply to %s (Gmail message_id=%s).", recipient, msg_id)
        return {
            "status": "sent",
            "message_id": msg_id,
            "thread_id": sent_thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": "Email sent successfully via Gmail API.",
        }
    except Exception as exc:
        logger.error("Failed to send email to %s: %s", recipient, exc)
        return {
            "status": "failed",
            "message_id": None,
            "thread_id": thread_id,
            "recipient": recipient,
            "subject": subject,
            "detail": f"Gmail API send error: {exc}",
        }
