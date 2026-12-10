"""
Real-Time Visualization & Execution Control Server for the AI Email Triage Agent.

Run:
    python web_server.py
Then open http://127.0.0.1:5050 in your browser.
"""

from __future__ import annotations

import json
import logging
import os
import queue
import threading
import time
from pathlib import Path
from typing import Any

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


from flask import Flask, Response, jsonify, request, send_file

from categorizer import categorize_email
from email_sender import send_reply
from gmail_client import fetch_inbox_emails, get_gmail_service, mark_email_processed
from main import DEMO_EMAILS
from reply_writer import write_reply

load_dotenv()

logging.basicConfig(
    level=getattr(logging, os.getenv("LOG_LEVEL", "INFO").upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("triage_web_server")

BASE_DIR = Path(__file__).resolve().parent
app = Flask(__name__)


class TriageController:
    """Thread-safe controller managing pipeline execution and SSE subscribers."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pause_event = threading.Event()
        self._pause_event.set()  # Set = not paused
        self._stop_event = threading.Event()
        self._worker: threading.Thread | None = None
        self._subscribers: list[queue.Queue[str]] = []

        self.state: dict[str, Any] = {
            "status": "idle",
            "mode": "demo",
            "auto_send": False,
            "current_stage": "idle",
            "active_email_id": None,
            "total_emails": 0,
            "processed_count": 0,
            "items": {},  # email_id -> {email, categorization, reply, send_result}
            "logs": [],
        }
        self._gmail_service: Any = None

    def subscribe(self) -> queue.Queue[str]:
        q: queue.Queue[str] = queue.Queue(maxsize=200)
        with self._lock:
            self._subscribers.append(q)
        return q

    def unsubscribe(self, q: queue.Queue[str]) -> None:
        with self._lock:
            if q in self._subscribers:
                self._subscribers.remove(q)

    def _broadcast(self, event_type: str, data: dict[str, Any]) -> None:
        payload = json.dumps({"type": event_type, "data": data})
        with self._lock:
            dead: list[queue.Queue[str]] = []
            for q in self._subscribers:
                try:
                    q.put_nowait(payload)
                except queue.Full:
                    dead.append(q)
            for q in dead:
                self._subscribers.remove(q)

    def _log(self, message: str, level: str = "info") -> None:
        entry = {
            "ts": time.strftime("%H:%M:%S"),
            "level": level,
            "message": message,
        }
        with self._lock:
            self.state["logs"].append(entry)
            self.state["logs"] = self.state["logs"][-120:]
        self._broadcast("log", entry)

    def _wait_if_paused(self) -> bool:
        """Block while paused; return False if stop was requested."""
        while not self._pause_event.is_set():
            if self._stop_event.is_set():
                return False
            time.sleep(0.15)
        return not self._stop_event.is_set()

    def get_snapshot(self) -> dict[str, Any]:
        with self._lock:
            return json.loads(json.dumps(self.state))

    def start(self, mode: str = "demo", max_emails: int = 5, auto_send: bool = False) -> tuple[bool, str]:
        with self._lock:
            if self.state["status"] in {"running", "paused"}:
                return False, "Pipeline is already running."
            self._stop_event.clear()
            self._pause_event.set()
            self.state.update(
                {
                    "status": "running",
                    "mode": mode,
                    "auto_send": auto_send,
                    "current_stage": "auth" if mode == "live" else "fetch",
                    "active_email_id": None,
                    "total_emails": 0,
                    "processed_count": 0,
                    "items": {},
                    "logs": [],
                }
            )

        self._broadcast("state_sync", self.get_snapshot())
        self._worker = threading.Thread(
            target=self._run_worker,
            args=(mode, max_emails, auto_send),
            daemon=True,
        )
        self._worker.start()
        return True, "Pipeline started."

    def pause(self) -> tuple[bool, str]:
        with self._lock:
            if self.state["status"] != "running":
                return False, "Pipeline is not currently running."
            self._pause_event.clear()
            self.state["status"] = "paused"
        self._log("Execution paused by user.", "warn")
        self._broadcast("status_change", {"status": "paused"})
        return True, "Paused."

    def resume(self) -> tuple[bool, str]:
        with self._lock:
            if self.state["status"] != "paused":
                return False, "Pipeline is not paused."
            self._pause_event.set()
            self.state["status"] = "running"
        self._log("Execution resumed by user.", "info")
        self._broadcast("status_change", {"status": "running"})
        return True, "Resumed."

    def stop(self) -> tuple[bool, str]:
        with self._lock:
            if self.state["status"] not in {"running", "paused"}:
                return False, "Pipeline is not active."
            self._stop_event.set()
            self._pause_event.set()
            self.state["status"] = "stopped"
            self.state["current_stage"] = "idle"
        self._log("Execution stopped by user.", "warn")
        self._broadcast("status_change", {"status": "stopped", "current_stage": "idle"})
        return True, "Stopped."

    def reset(self) -> None:
        self.stop()
        with self._lock:
            self.state.update(
                {
                    "status": "idle",
                    "current_stage": "idle",
                    "active_email_id": None,
                    "total_emails": 0,
                    "processed_count": 0,
                    "items": {},
                    "logs": [],
                }
            )
        self._broadcast("state_sync", self.get_snapshot())

    def decide_reply(self, email_id: str, approved: bool, edited_body: str | None = None) -> tuple[bool, dict[str, Any]]:
        with self._lock:
            record = self.state["items"].get(email_id)
            if not record or not record.get("reply"):
                return False, {"error": "Email or draft reply not found."}
            reply_data = dict(record["reply"])
            if edited_body is not None and edited_body.strip():
                reply_data["reply_body"] = edited_body.strip()
                record["reply"]["reply_body"] = reply_data["reply_body"]
            mode = self.state["mode"]
            service = self._gmail_service

        result = send_reply(
            reply_data=reply_data,
            service=service,
            approved=approved,
            auto_send=False,
            dry_run=(mode == "demo"),
        )
        with self._lock:
            self.state["items"][email_id]["send_result"] = result

        action_word = "Approved & sent" if approved else "Rejected"
        self._log(f"{action_word} reply for '{reply_data.get('subject', email_id)}' -> {result['status']}")
        self._broadcast("item_updated", {"email_id": email_id, "item": self.state["items"][email_id]})
        return True, result

    def _set_stage(self, stage: str, email_id: str | None = None) -> None:
        with self._lock:
            self.state["current_stage"] = stage
            self.state["active_email_id"] = email_id
        self._broadcast("stage", {"stage": stage, "email_id": email_id})

    def _run_worker(self, mode: str, max_emails: int, auto_send: bool) -> None:
        try:
            if mode == "live":
                self._set_stage("auth")
                self._log("Authenticating with Gmail API...")
                self._gmail_service = get_gmail_service()
                if not self._wait_if_paused():
                    return
                self._set_stage("fetch")
                self._log(f"Fetching up to {max_emails} unread email(s) from Gmail...")
                emails = fetch_inbox_emails(service=self._gmail_service, max_results=max_emails, skip_processed=True)
            else:
                self._gmail_service = None
                self._set_stage("fetch")
                self._log(f"Loading {min(max_emails, len(DEMO_EMAILS))} demo email(s)...")
                time.sleep(0.4)
                emails = DEMO_EMAILS[:max_emails]

            with self._lock:
                self.state["total_emails"] = len(emails)
            self._broadcast("emails_loaded", {"count": len(emails)})
            self._log(f"Loaded {len(emails)} email(s) into triage queue.")

            for idx, em in enumerate(emails, start=1):
                if not self._wait_if_paused():
                    return

                email_id = str(em.get("id", f"email-{idx}"))
                with self._lock:
                    self.state["items"][email_id] = {
                        "email": em,
                        "categorization": None,
                        "reply": None,
                        "send_result": None,
                    }
                self._broadcast("item_updated", {"email_id": email_id, "item": self.state["items"][email_id]})

                # Categorize
                self._set_stage("categorize", email_id)
                self._log(f"[{idx}/{len(emails)}] Categorizing: {em.get('subject')}")
                cat = categorize_email(em)
                with self._lock:
                    self.state["items"][email_id]["categorization"] = cat
                self._broadcast("item_updated", {"email_id": email_id, "item": self.state["items"][email_id]})

                if not self._wait_if_paused():
                    return

                # Draft Reply
                self._set_stage("draft_reply", email_id)
                self._log(f"[{idx}/{len(emails)}] Drafting reply ({cat['category']} / {cat['priority']})...")
                reply = write_reply(em, cat)
                with self._lock:
                    self.state["items"][email_id]["reply"] = reply
                self._broadcast("item_updated", {"email_id": email_id, "item": self.state["items"][email_id]})

                if not self._wait_if_paused():
                    return

                # Approval Gate / Send
                self._set_stage("send", email_id)
                send_res = send_reply(
                    reply_data=reply,
                    service=self._gmail_service,
                    approved=None,
                    auto_send=auto_send,
                    dry_run=(mode == "demo"),
                )
                with self._lock:
                    self.state["items"][email_id]["send_result"] = send_res
                    self.state["processed_count"] = idx

                if mode == "live" and email_id:
                    mark_email_processed(email_id)

                self._log(f"[{idx}/{len(emails)}] Status: {send_res['status']} — {send_res['detail']}")
                self._broadcast("item_updated", {"email_id": email_id, "item": self.state["items"][email_id]})
                time.sleep(0.25)

            with self._lock:
                self.state["status"] = "completed"
                self.state["current_stage"] = "done"
                self.state["active_email_id"] = None
            self._log("Triage pipeline completed.", "success")
            self._broadcast("status_change", {"status": "completed", "current_stage": "done"})
        except Exception as exc:
            logger.exception("Pipeline error")
            with self._lock:
                self.state["status"] = "error"
                self.state["current_stage"] = "idle"
            self._log(f"Pipeline error: {exc}", "error")
            self._broadcast("status_change", {"status": "error", "error": str(exc)})


controller = TriageController()


@app.route("/")
def index() -> Any:
    return send_file(BASE_DIR / "dashboard.html")


@app.route("/api/state")
def api_state() -> Any:
    return jsonify(controller.get_snapshot())


@app.route("/api/start", methods=["POST"])
def api_start() -> Any:
    body = request.get_json(silent=True) or {}
    mode = "live" if body.get("mode") == "live" else "demo"
    max_emails = max(1, min(25, int(body.get("max_emails", 5))))
    auto_send = bool(body.get("auto_send", False))
    ok, msg = controller.start(mode=mode, max_emails=max_emails, auto_send=auto_send)
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 409)


@app.route("/api/pause", methods=["POST"])
def api_pause() -> Any:
    ok, msg = controller.pause()
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 409)


@app.route("/api/resume", methods=["POST"])
def api_resume() -> Any:
    ok, msg = controller.resume()
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 409)


@app.route("/api/stop", methods=["POST"])
def api_stop() -> Any:
    ok, msg = controller.stop()
    return jsonify({"ok": ok, "message": msg}), (200 if ok else 409)


@app.route("/api/reset", methods=["POST"])
def api_reset() -> Any:
    controller.reset()
    return jsonify({"ok": True, "message": "Reset complete."})


@app.route("/api/approve/<email_id>", methods=["POST"])
def api_approve(email_id: str) -> Any:
    body = request.get_json(silent=True) or {}
    ok, result = controller.decide_reply(email_id, approved=True, edited_body=body.get("reply_body"))
    return jsonify({"ok": ok, "result": result}), (200 if ok else 404)


@app.route("/api/reject/<email_id>", methods=["POST"])
def api_reject(email_id: str) -> Any:
    ok, result = controller.decide_reply(email_id, approved=False)
    return jsonify({"ok": ok, "result": result}), (200 if ok else 404)


@app.route("/api/events")
def api_events() -> Response:
    q = controller.subscribe()

    def stream() -> Any:
        try:
            yield f"data: {json.dumps({'type': 'state_sync', 'data': controller.get_snapshot()})}\n\n"
            while True:
                try:
                    msg = q.get(timeout=15)
                    yield f"data: {msg}\n\n"
                except queue.Empty:
                    yield ": keepalive\n\n"
        finally:
            controller.unsubscribe(q)

    return Response(stream(), mimetype="text/event-stream")


if __name__ == "__main__":
    port = int(os.getenv("DASHBOARD_PORT", "5050"))
    print(f"Starting AI Email Triage Dashboard at http://127.0.0.1:{port}")
    app.run(host="127.0.0.1", port=port, debug=False, threaded=True)
