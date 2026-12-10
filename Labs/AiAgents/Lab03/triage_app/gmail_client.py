"""
Gmail API client module for the AI Email Triage Agent.

Handles OAuth 2.0 authentication (with scope verification and reauthorization),
paginated fetching of inbox/unread emails, MIME/HTML body extraction,
and duplicate-prevention tracking via processed message IDs.
"""

from __future__ import annotations

import base64
import binascii
import importlib
import json
import logging
import os
import re
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Callable

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Scopes required for reading inbox emails and sending replies.
DEFAULT_SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
]

BASE_DIR = Path(__file__).resolve().parent


class _HTMLTextExtractor(HTMLParser):
    """Lightweight HTML-to-text converter using Python's standard library."""

    def __init__(self) -> None:
        super().__init__()
        self._chunks: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() in {"script", "style", "head"}:
            self._skip_depth += 1
        elif tag.lower() in {"p", "br", "div", "li", "tr", "h1", "h2", "h3", "h4"}:
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in {"script", "style", "head"} and self._skip_depth > 0:
            self._skip_depth -= 1

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self._chunks.append(data)

    def get_text(self) -> str:
        raw = "".join(self._chunks)
        lines = [line.strip() for line in raw.splitlines()]
        cleaned = "\n".join(line for line in lines if line)
        return re.sub(r"\n{3,}", "\n\n", cleaned).strip()


def html_to_plain_text(html_content: str) -> str:
    """Convert HTML email content to readable plain text."""
    if not html_content:
        return ""
    try:
        bs4_mod = importlib.import_module("bs4")
        soup = bs4_mod.BeautifulSoup(html_content, "html.parser")
        for tag in soup(["script", "style", "head"]):
            tag.decompose()
        text = soup.get_text(separator="\n")
        lines = [line.strip() for line in text.splitlines()]
        return "\n".join(line for line in lines if line).strip()
    except ImportError:
        parser = _HTMLTextExtractor()
        parser.feed(html_content)
        parser.close()
        return parser.get_text()


def _resolve_path(path_value: str | Path, check_parent: bool = False) -> Path:
    path = Path(path_value)
    if path.is_absolute():
        return path
    local_candidate = BASE_DIR / path
    if local_candidate.exists() or not check_parent:
        return local_candidate
    parent_candidate = BASE_DIR.parent / path
    return parent_candidate if parent_candidate.exists() else local_candidate


def _is_client_secrets_file(path: Path) -> bool:
    """Return True if a JSON file holds OAuth client config ('installed' or 'web')."""
    if not path.exists():
        return False
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return isinstance(data, dict) and ("installed" in data or "web" in data)
    except Exception:
        return False


def _resolve_auth_paths() -> tuple[Path, Path]:
    """
    Resolve client credentials path and authorized user token path safely.

    If `credentials.json` is absent but `token.json` actually contains the OAuth
    client secrets (`{"installed": ...}`), use `token.json` as the client
    secrets file and store the user's OAuth token in `authorized_token.json`
    so the client secrets file is never overwritten.
    """
    creds_env = os.getenv("GMAIL_CREDENTIALS_FILE", "credentials.json")
    token_env = os.getenv("GMAIL_TOKEN_FILE", "token.json")

    creds_path = _resolve_path(creds_env, check_parent=True)
    token_path = _resolve_path(token_env, check_parent=True)

    if not creds_path.exists() and _is_client_secrets_file(token_path):
        logger.info(
            "Detected OAuth client secrets inside %s; storing user OAuth token in authorized_token.json.",
            token_path.name,
        )
        creds_path = token_path
        token_path = _resolve_path(os.getenv("GMAIL_AUTHORIZED_TOKEN_FILE", "authorized_token.json"), check_parent=True)

    return creds_path, token_path


def get_gmail_service(scopes: list[str] | None = None) -> Any:
    """
    Authenticate with the Gmail API and return an authorized service resource.

    Reuses existing credentials/token files, refreshes expired tokens, and
    triggers OAuth reauthorization if required scopes are missing.
    """
    try:
        Request = importlib.import_module("google.auth.transport.requests").Request
        Credentials = importlib.import_module("google.oauth2.credentials").Credentials
        build = importlib.import_module("googleapiclient.discovery").build
    except ImportError as exc:
        raise ImportError(
            "Missing Google API dependencies. Install them with: "
            "pip install google-api-python-client google-auth google-auth-httplib2 google-auth-oauthlib"
        ) from exc

    required_scopes = scopes or DEFAULT_SCOPES
    creds_path, token_path = _resolve_auth_paths()

    creds: Any = None
    if token_path.exists() and not _is_client_secrets_file(token_path):
        try:
            creds = Credentials.from_authorized_user_file(str(token_path), required_scopes)
        except Exception as exc:
            logger.warning("Could not load existing token file (%s): %s", token_path.name, exc)
            creds = None

    needs_reauth = False
    if creds is not None:
        granted = set(creds.scopes or [])
        if granted and not set(required_scopes).issubset(granted):
            logger.info("Existing token is missing required Gmail scopes; reauthorizing.")
            needs_reauth = True

    if not creds or not creds.valid or needs_reauth:
        if creds and creds.expired and creds.refresh_token and not needs_reauth:
            try:
                logger.info("Refreshing expired Gmail OAuth token...")
                creds.refresh(Request())
            except Exception as exc:
                logger.warning("Token refresh failed (%s); falling back to OAuth login.", exc)
                creds = None

        if not creds or not creds.valid or needs_reauth:
            if not creds_path.exists():
                raise FileNotFoundError(
                    f"Gmail OAuth credentials file not found at {creds_path}. "
                    "Place credentials.json in the Lab03 directory or set GMAIL_CREDENTIALS_FILE."
                )
            try:
                InstalledAppFlow = importlib.import_module("google_auth_oauthlib.flow").InstalledAppFlow
            except ImportError as exc:
                raise ImportError(
                    "google-auth-oauthlib is required for interactive OAuth login. "
                    "Install it with: pip install google-auth-oauthlib"
                ) from exc

            logger.info("Starting OAuth 2.0 flow using %s...", creds_path.name)
            flow = InstalledAppFlow.from_client_secrets_file(str(creds_path), required_scopes)
            creds = flow.run_local_server(port=0)

        token_path.write_text(creds.to_json(), encoding="utf-8")
        logger.info("Saved authorized Gmail token to %s.", token_path.name)

    return build("gmail", "v1", credentials=creds, cache_discovery=False)


def load_processed_ids(store_path: str | Path | None = None) -> set[str]:
    """Load previously processed Gmail message IDs from disk."""
    path = _resolve_path(store_path or os.getenv("PROCESSED_IDS_FILE", "processed_ids.json"))
    if not path.exists():
        return set()
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, list):
            return {str(item) for item in data}
    except Exception as exc:
        logger.warning("Failed to read processed IDs from %s: %s", path.name, exc)
    return set()


def save_processed_ids(processed_ids: set[str], store_path: str | Path | None = None) -> None:
    """Persist processed Gmail message IDs to disk."""
    path = _resolve_path(store_path or os.getenv("PROCESSED_IDS_FILE", "processed_ids.json"))
    path.write_text(json.dumps(sorted(processed_ids), indent=2), encoding="utf-8")


def mark_email_processed(email_id: str, store_path: str | Path | None = None) -> set[str]:
    """Record a single Gmail message ID as processed."""
    ids = load_processed_ids(store_path)
    ids.add(str(email_id))
    save_processed_ids(ids, store_path)
    return ids


def _decode_base64_body(data: str | None) -> str:
    """Safely decode a Gmail base64url-encoded payload part."""
    if not data:
        return ""
    try:
        padded = data + "=" * (-len(data) % 4)
        raw_bytes = base64.urlsafe_b64decode(padded.encode("utf-8"))
        return raw_bytes.decode("utf-8", errors="replace")
    except (binascii.Error, ValueError) as exc:
        logger.warning("Failed to decode base64 email body: %s", exc)
        return ""


def _extract_body_from_payload(payload: dict[str, Any]) -> str:
    """Recursively extract plain-text or HTML body from a Gmail message payload."""
    if not payload:
        return ""

    plain_parts: list[str] = []
    html_parts: list[str] = []

    def _walk(part: dict[str, Any]) -> None:
        mime_type = (part.get("mimeType") or "").lower()
        body_data = (part.get("body") or {}).get("data")

        if mime_type == "text/plain" and body_data:
            plain_parts.append(_decode_base64_body(body_data))
        elif mime_type == "text/html" and body_data:
            html_parts.append(_decode_base64_body(body_data))

        for sub_part in part.get("parts") or []:
            _walk(sub_part)

    _walk(payload)

    if plain_parts:
        return "\n".join(p.strip() for p in plain_parts if p.strip()).strip()
    if html_parts:
        return "\n".join(html_to_plain_text(h) for h in html_parts if h.strip()).strip()

    # Fallback for single-part messages without explicit text/plain or text/html
    top_data = (payload.get("body") or {}).get("data")
    if top_data:
        decoded = _decode_base64_body(top_data)
        if "<html" in decoded.lower() or "<body" in decoded.lower():
            return html_to_plain_text(decoded)
        return decoded.strip()

    return ""


def normalize_gmail_message(raw_message: dict[str, Any]) -> dict[str, Any]:
    """Normalize a raw Gmail API message resource into a clean structured dictionary."""
    payload = raw_message.get("payload") or {}
    headers_list = payload.get("headers") or []
    headers = {
        str(h.get("name", "")).lower(): str(h.get("value", ""))
        for h in headers_list
        if isinstance(h, dict)
    }

    body = _extract_body_from_payload(payload)
    if not body:
        body = str(raw_message.get("snippet") or "").strip()

    return {
        "id": str(raw_message.get("id", "")),
        "thread_id": str(raw_message.get("threadId", "")),
        "sender": headers.get("from", "Unknown Sender"),
        "recipient": headers.get("to", ""),
        "subject": headers.get("subject", "(No Subject)"),
        "timestamp": headers.get("date", ""),
        "message_id_header": headers.get("message-id", ""),
        "references": headers.get("references", ""),
        "snippet": str(raw_message.get("snippet") or ""),
        "body": body,
        "labels": list(raw_message.get("labelIds") or []),
    }


def fetch_inbox_emails(
    service: Any,
    query: str | None = None,
    max_results: int = 10,
    skip_processed: bool = True,
    processed_ids_file: str | Path | None = None,
    on_progress: Callable[[str, dict[str, Any]], None] | None = None,
) -> list[dict[str, Any]]:
    """
    Fetch emails from Gmail using pagination, skipping already-processed IDs.

    Args:
        service: Authorized Gmail API service object.
        query: Gmail search query (default: 'in:inbox is:unread').
        max_results: Maximum number of new emails to return.
        skip_processed: Whether to filter out IDs already recorded on disk.
        processed_ids_file: Optional custom path for processed IDs JSON.
        on_progress: Optional callback(event_name, payload) for live updates.
    """
    search_query = query or os.getenv("GMAIL_SEARCH_QUERY", "in:inbox is:unread")
    processed_ids = load_processed_ids(processed_ids_file) if skip_processed else set()

    collected: list[dict[str, Any]] = []
    page_token: str | None = None

    while len(collected) < max_results:
        page_size = min(50, max_results - len(collected))
        request_kwargs: dict[str, Any] = {
            "userId": "me",
            "q": search_query,
            "maxResults": page_size,
        }
        if page_token:
            request_kwargs["pageToken"] = page_token

        response = service.users().messages().list(**request_kwargs).execute()
        message_refs = response.get("messages") or []
        if not message_refs:
            break

        for ref in message_refs:
            msg_id = str(ref.get("id", ""))
            if not msg_id or (skip_processed and msg_id in processed_ids):
                continue

            try:
                raw_msg = (
                    service.users()
                    .messages()
                    .get(userId="me", id=msg_id, format="full")
                    .execute()
                )
                normalized = normalize_gmail_message(raw_msg)
                collected.append(normalized)
                if on_progress:
                    on_progress("email_fetched", {"email_id": msg_id, "subject": normalized["subject"]})
            except Exception as exc:
                logger.error("Failed to fetch or parse message %s: %s", msg_id, exc)

            if len(collected) >= max_results:
                break

        page_token = response.get("nextPageToken")
        if not page_token:
            break

    logger.info("Fetched %d email(s) matching query %r.", len(collected), search_query)
    return collected
