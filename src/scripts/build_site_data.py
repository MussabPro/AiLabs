"""Build public course catalog, slide PDFs, and encrypted student/teacher bundles.

Never exposes `teacher/`, `.env`, tokens, credentials, or plaintext student data.

Usage:
    python3 src/scripts/build_site_data.py
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path
from typing import Any

import yaml
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[1]
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from pptx_to_pdf import convert_pptx_to_pdf

DATA_DIR = REPO_ROOT / "data"
SLIDES_OUT_DIR = DATA_DIR / "slides"
STUDENTS_ENC_DIR = DATA_DIR / "students"
TEACHER_DIR = REPO_ROOT / "teacher"

PUBLIC_ROOTS = ["handbooks", "slides", "labs", "agents", "tasks"]
ALLOWED_EXTS = {
    ".pdf", ".md", ".py", ".sh", ".ipynb", ".csv", ".json", ".txt",
    ".png", ".jpg", ".jpeg", ".webp", ".pptx", ".html", ".example",
}
FORBIDDEN_NAMES = {
    ".env", "token.json", "authorized_token.json",
    "credentials.json", "processed_ids.json", ".DS_Store",
}
PBKDF2_ITERATIONS = 150_000


def norm_roll(roll: str) -> str:
    return re.sub(r"\s+", "", str(roll or "")).upper()


def norm_repo(url: str) -> str:
    u = str(url or "").strip().lower()
    u = re.sub(r"^https?://", "", u)
    u = re.sub(r"^www\.", "", u)
    u = u.rstrip("/")
    if u.endswith(".git"):
        u = u[:-4]
    return u


def encrypt_json_payload(payload: dict[str, Any], passphrase: str) -> dict[str, Any]:
    salt = os.urandom(16)
    nonce = os.urandom(12)
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    key = kdf.derive(passphrase.encode("utf-8"))
    aes = AESGCM(key)
    plaintext = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    ct = aes.encrypt(nonce, plaintext, None)
    return {
        "v": 1,
        "alg": "AES-256-GCM",
        "kdf": "PBKDF2-SHA256",
        "iter": PBKDF2_ITERATIONS,
        "salt": base64.b64encode(salt).decode("ascii"),
        "iv": base64.b64encode(nonce).decode("ascii"),
        "ct": base64.b64encode(ct).decode("ascii"),
    }


def _build_node(directory: Path) -> dict[str, Any]:
    children: list[dict[str, Any]] = []
    entries = sorted(directory.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower()))
    for p in entries:
        if p.name in FORBIDDEN_NAMES or p.name == "__pycache__" or p.name.endswith(".env"):
            continue
        if "token" in p.name.lower() or "credential" in p.name.lower():
            continue
        rel = p.relative_to(REPO_ROOT).as_posix()
        if p.is_dir():
            sub = _build_node(p)
            if sub["children"]:
                children.append(sub)
        else:
            ext = p.suffix.lower()
            if ext not in ALLOWED_EXTS and p.name != ".env.example":
                continue
            item: dict[str, Any] = {
                "type": "file",
                "name": p.name,
                "path": rel,
                "ext": ".env.example" if p.name == ".env.example" else ext,
                "size": p.stat().st_size,
            }
            if ext == ".pptx":
                pdf_out = SLIDES_OUT_DIR / f"{p.stem}.pdf"
                if not pdf_out.exists() or pdf_out.stat().st_mtime < p.stat().st_mtime:
                    count, method = convert_pptx_to_pdf(p, pdf_out)
                else:
                    count, method = 0, "cached-pdf"
                item["pdfPath"] = pdf_out.relative_to(REPO_ROOT).as_posix()
                if count:
                    item["slideCount"] = count
                item["conversion"] = method
            children.append(item)

    return {
        "type": "dir",
        "name": directory.name,
        "path": directory.relative_to(REPO_ROOT).as_posix(),
        "children": children,
    }


def build_catalog() -> list[dict[str, Any]]:
    tree: list[dict[str, Any]] = []
    for root_name in PUBLIC_ROOTS:
        root_dir = REPO_ROOT / root_name
        if not root_dir.exists():
            continue
        node = _build_node(root_dir)
        if node["children"]:
            tree.append(node)
    return tree


def build_formula_metadata() -> dict[str, Any]:
    cfg_path = TEACHER_DIR / "src" / "marking" / "config.yaml"
    defaults = {"task_01": 1.0, "task_02a": 2.0, "task_02b": 2.0, "task_03": 2.0, "presentation": 3.0}
    maxes = {"task_01": 2.0, "task_02a": 5.0, "task_02b": 4.0, "task_03": 2.0, "presentation": 15.0}
    if cfg_path.exists():
        cfg = yaml.safe_load(cfg_path.read_text(encoding="utf-8")) or {}
        w_cfg = cfg.get("weights", {}).get("defaults", {})
        for k in defaults:
            if k in w_cfg:
                defaults[k] = float(w_cfg[k])
        checks = cfg.get("checks", {})
        for k in ("task_01", "task_02a", "task_02b", "task_03"):
            if k in checks and isinstance(checks[k], list):
                maxes[k] = float(len(checks[k]))
        pres_max = cfg.get("presentations", {}).get("max_score")
        if pres_max:
            maxes["presentation"] = float(pres_max)

    return {
        "totalWeight": 10.0,
        "roundingStep": 0.25,
        "components": [
            {"key": "task_01", "code": "T01", "name": "Task 01: GitHub profile", "max": maxes["task_01"], "weight": defaults["task_01"]},
            {"key": "task_02a", "code": "T02A", "name": "Task 02A: Group & repository", "max": maxes["task_02a"], "weight": defaults["task_02a"]},
            {"key": "task_02b", "code": "T02B", "name": "Task 02B: Setup & branch", "max": maxes["task_02b"], "weight": defaults["task_02b"]},
            {"key": "task_03", "code": "T03", "name": "Task 03: Project proposal", "max": maxes["task_03"], "weight": defaults["task_03"]},
            {"key": "presentation", "code": "P", "name": "Presentation & demonstration", "max": maxes["presentation"], "weight": defaults["presentation"]},
        ],
    }


def build_marks_breakdown(formula: dict[str, Any]) -> dict[str, Any]:
    pdf_src = TEACHER_DIR / "docs" / "prints" / "Marks_Breakdown.pdf"
    pdf_dst = DATA_DIR / "marks-breakdown.pdf"
    if pdf_src.exists():
        if not pdf_dst.exists() or pdf_dst.stat().st_mtime < pdf_src.stat().st_mtime:
            shutil.copy2(pdf_src, pdf_dst)

    cfg_path = TEACHER_DIR / "src" / "marking" / "config.yaml"
    existing_json = DATA_DIR / "marks-breakdown.json"
    if not cfg_path.exists() and existing_json.exists():
        return json.loads(existing_json.read_text(encoding="utf-8"))

    cfg: dict[str, Any] = {}
    if cfg_path.exists():
        cfg = yaml.safe_load(cfg_path.read_text(encoding="utf-8")) or {}

    course_cfg = cfg.get("course", {})
    deadlines_cfg = cfg.get("deadlines", {})
    checks_cfg = cfg.get("checks", {})

    repo_prefix = str(course_cfg.get("repo_prefix", "AI-F26-Project"))
    gmail_label = str(cfg.get("gmail", {}).get("label", "BS-CS-AI"))

    def _due_label(task_key: str, fallback: str) -> str:
        label = str(deadlines_cfg.get(task_key, {}).get("label", fallback))
        return f"{label}, 23:59 PKT"

    def _late_label(task_key: str, fallback: str) -> str:
        pol = str(deadlines_cfg.get(task_key, {}).get("late_policy", "")).lower()
        if pol == "zero":
            return "0 marks after deadline"
        if pol == "half":
            return "50% of marks scored"
        return fallback

    comp_map = {c["key"]: c for c in formula["components"]}

    check_details: dict[str, str] = {
        "T01_GITHUB_URL": "Must be an individual GitHub profile URL (https://github.com/<username>), not a repository link or extra text.",
        "T01_ROLL_FORMAT": "Must match the 8-digit prefix and 3-digit suffix format (DDDDDDDD-DDD, e.g. 24014119-131).",
        "T02A_MEMBERS": "All listed member roll numbers are valid, distinct, and registered.",
        "T02A_LEADER": "Group leader roll number is valid and included among the group members.",
        "T02A_REPO_NAME": f"Repository name matches {repo_prefix}-<codes> with exact capitalisation.",
        "T02A_ROLL_ORDER": "Three-digit roll number suffixes in the repository name appear in strictly ascending order.",
        "T02A_REPO_LINK": "Submitted URL resolves to a GitHub repository (not a user profile).",
        "T02B_SCREENSHOT": "Setup check screenshot (verify.sh output) submitted through the Task 02B form.",
        "T02B_NO_PLAGIARISM": "Verified across sections via file hash, decoded pixel data, and OCR identity matching; plagiarism scores 0 for Task 02B.",
        "T02B_BRANCH_CHECKBOX": "Branch creation confirmation ticked on the submission form.",
        "T02B_BRANCH_EXISTS": "Remote branch following <name>-<3-digit-code> exists on the group GitHub repository.",
        "T03_EMAIL_SUBJECT": f"Email sent to course inbox (label {gmail_label}) with subject 'AI Lab Task 03 Proposal - <Repository Name>'.",
        "T03_REPO_LINK": "Proposal email includes the registered group repository URL containing PROPOSAL.md on main.",
    }

    def _task_checks(task_key: str, defaults_list: list[tuple[str, str]]) -> list[dict[str, Any]]:
        raw_list = checks_cfg.get(task_key)
        items: list[tuple[str, str]] = []
        if isinstance(raw_list, list) and raw_list:
            for entry in raw_list:
                cid = str(entry.get("id", ""))
                lbl = str(entry.get("label", cid))
                items.append((cid, lbl))
        else:
            items = defaults_list
        return [
            {
                "id": cid,
                "label": lbl,
                "marks": 1,
                "detail": check_details.get(cid, lbl),
            }
            for cid, lbl in items
        ]

    t01_checks = _task_checks(
        "task_01",
        [
            ("T01_GITHUB_URL", "Valid GitHub account URL"),
            ("T01_ROLL_FORMAT", "Roll number in correct format"),
        ],
    )
    t02a_checks = _task_checks(
        "task_02a",
        [
            ("T02A_MEMBERS", "Group members entered correctly"),
            ("T02A_LEADER", "Group leader entered correctly"),
            ("T02A_REPO_NAME", "Repository name matches required format and capitalisation"),
            ("T02A_ROLL_ORDER", "Last three digits of members' roll numbers in ascending order"),
            ("T02A_REPO_LINK", "Submitted link is a GitHub repository URL"),
        ],
    )
    t02b_checks = _task_checks(
        "task_02b",
        [
            ("T02B_SCREENSHOT", "Screenshot submitted"),
            ("T02B_NO_PLAGIARISM", "No plagiarism detected by hash, pixel, or OCR check"),
            ("T02B_BRANCH_CHECKBOX", "Branch confirmation checkbox ticked"),
            ("T02B_BRANCH_EXISTS", "Branch exists on group repository and follows firstname-code order"),
        ],
    )
    t03_checks = _task_checks(
        "task_03",
        [
            ("T03_EMAIL_SUBJECT", "Email subject follows required Task 03 format"),
            ("T03_REPO_LINK", "Email includes valid group repository URL"),
        ],
    )

    total_raw = sum(float(c["max"]) for c in formula["components"])

    return {
        "semester": str(course_cfg.get("semester", "Fall 2026")),
        "sections": list(course_cfg.get("sections", ["C", "D"])),
        "timezone": "PKT (UTC+05:00)",
        "totalRawMarks": total_raw,
        "totalWeight": float(formula["totalWeight"]),
        "roundingStep": float(formula["roundingStep"]),
        "policies": [
            "Sections C and D are evaluated, stored, and reported separately using identical component weights.",
            "Every coursework check in Tasks 01, 02A, 02B, and 03 is binary (Pass = 1, Fail = 0).",
            "Group assessments (Task 02A, Task 03, and Presentation) assign the group score equally to every registered member.",
            "Final weighted marks out of 10 are rounded to the nearest 0.25 step (.00, .25, .50, .75) with no uniform grace adjustment.",
        ],
        "components": [
            {
                "code": "T01",
                "name": comp_map["task_01"]["name"],
                "scope": "Individual",
                "max": comp_map["task_01"]["max"],
                "weight": comp_map["task_01"]["weight"],
                "deadline": _due_label("task_01", "28 November 2026"),
                "latePolicy": _late_label("task_01", "0 marks after deadline"),
                "specPath": "tasks/01-github-profile/README.md",
            },
            {
                "code": "T02A",
                "name": comp_map["task_02a"]["name"],
                "scope": "Group",
                "max": comp_map["task_02a"]["max"],
                "weight": comp_map["task_02a"]["weight"],
                "deadline": _due_label("task_02a", "3 December 2026"),
                "latePolicy": _late_label("task_02a", "50% of marks scored"),
                "specPath": "tasks/02-group-setup/README.md",
            },
            {
                "code": "T02B",
                "name": comp_map["task_02b"]["name"],
                "scope": "Individual",
                "max": comp_map["task_02b"]["max"],
                "weight": comp_map["task_02b"]["weight"],
                "deadline": _due_label("task_02b", "3 December 2026"),
                "latePolicy": f"{_late_label('task_02b', '50% of marks scored')} (0 on plagiarism)",
                "specPath": "tasks/02-group-setup/README.md",
            },
            {
                "code": "T03",
                "name": comp_map["task_03"]["name"],
                "scope": "Group",
                "max": comp_map["task_03"]["max"],
                "weight": comp_map["task_03"]["weight"],
                "deadline": _due_label("task_03", "13 December 2026"),
                "latePolicy": _late_label("task_03", "50% of marks scored"),
                "specPath": "tasks/03-proposal/README.md",
            },
            {
                "code": "P",
                "name": comp_map["presentation"]["name"],
                "scope": "Group",
                "max": comp_map["presentation"]["max"],
                "weight": comp_map["presentation"]["weight"],
                "deadline": "Evaluated live in lab",
                "latePolicy": "Conducted live",
                "specPath": "data/marks-breakdown.pdf",
            },
        ],
        "tasks": [
            {
                "code": "T01",
                "title": "Task 01 — GitHub Account & Profile",
                "scope": "Individual",
                "max": comp_map["task_01"]["max"],
                "weight": comp_map["task_01"]["weight"],
                "deadline": _due_label("task_01", "28 November 2026"),
                "latePolicy": _late_label("task_01", "0 marks after deadline"),
                "specPath": "tasks/01-github-profile/README.md",
                "checks": t01_checks,
            },
            {
                "code": "T02A",
                "title": "Task 02A — Group Registration & Repository",
                "scope": "Group",
                "max": comp_map["task_02a"]["max"],
                "weight": comp_map["task_02a"]["weight"],
                "deadline": _due_label("task_02a", "3 December 2026"),
                "latePolicy": _late_label("task_02a", "50% of marks scored"),
                "specPath": "tasks/02-group-setup/README.md",
                "checks": t02a_checks,
            },
            {
                "code": "T02B",
                "title": "Task 02B — Environment Setup & Git Branch",
                "scope": "Individual",
                "max": comp_map["task_02b"]["max"],
                "weight": comp_map["task_02b"]["weight"],
                "deadline": _due_label("task_02b", "3 December 2026"),
                "latePolicy": f"{_late_label('task_02b', '50% of marks scored')} (0 on plagiarism)",
                "specPath": "tasks/02-group-setup/README.md",
                "checks": t02b_checks,
            },
            {
                "code": "T03",
                "title": "Task 03 — Project Proposal Submission",
                "scope": "Group",
                "max": comp_map["task_03"]["max"],
                "weight": comp_map["task_03"]["weight"],
                "deadline": _due_label("task_03", "13 December 2026"),
                "latePolicy": f"{_late_label('task_03', '50% of marks scored')} (latest on-time email, or earliest late email)",
                "specPath": "tasks/03-proposal/README.md",
                "checks": t03_checks,
            },
        ],
        "presentation": {
            "code": "P",
            "title": "Presentation & Demonstration",
            "scope": "Group",
            "max": comp_map["presentation"]["max"],
            "weight": comp_map["presentation"]["weight"],
            "pdfPath": "data/marks-breakdown.pdf",
            "sections": [
                {"name": "Presentation", "marks": 5, "summary": "Problem statement, perceive-decide-act loop, PROPOSAL.md flowchart on main, original agent, commits from all members"},
                {"name": "Demo", "marks": 5, "summary": "Starts from README command, completes end-to-end task, accurate output, handles empty and invalid input without crashing"},
                {"name": "Secrets", "marks": 2, "summary": ".env present, no hardcoded keys, .gitignore excludes .env, zero secrets or personal data in Git history or browser storage"},
                {"name": "requirements.txt", "marks": 1, "summary": "requirements.txt exists and installs without errors"},
                {"name": "README", "marks": 1, "summary": "Software runs by following only the repository README"},
                {"name": "Understanding", "marks": 1, "summary": "Four individual viva questions (0.25 each) distributed across group members"},
            ],
        },
    }


def _load_env_password() -> str:
    if load_dotenv is not None:
        for env_file in (REPO_ROOT / ".env", TEACHER_DIR / ".env"):
            if env_file.exists():
                load_dotenv(env_file, override=False)
    return (os.getenv("TEACHER_PASSWORD") or os.getenv("ADMIN_PASSWORD") or "").strip()


def build_encrypted_bundles() -> dict[str, Any]:
    c_file = TEACHER_DIR / "data" / "section_c" / "results.json"
    d_file = TEACHER_DIR / "data" / "section_d" / "results.json"
    summary_file = TEACHER_DIR / "data" / "exports" / "summary.json"
    teacher_out = DATA_DIR / "teacher.enc.json"

    STUDENTS_ENC_DIR.mkdir(parents=True, exist_ok=True)
    if not (c_file.exists() and d_file.exists()):
        existing_count = len(list(STUDENTS_ENC_DIR.glob("*.json")))
        return {
            "studentRecordsEncrypted": existing_count,
            "teacherEncrypted": teacher_out.exists(),
        }

    for old in STUDENTS_ENC_DIR.glob("*.json"):
        old.unlink()

    info: dict[str, Any] = {"studentRecordsEncrypted": 0, "teacherEncrypted": False}

    sec_c = json.loads(c_file.read_text(encoding="utf-8"))
    sec_d = json.loads(d_file.read_text(encoding="utf-8"))
    summary = json.loads(summary_file.read_text(encoding="utf-8")) if summary_file.exists() else {}

    count = 0
    sample_names: list[str] = []
    for sec_data in (sec_c, sec_d):
        for s in sec_data.get("students", []):
            if s.get("name") and len(sample_names) < 8:
                sample_names.append(str(s["name"]))
            r_norm = norm_roll(s.get("roll", ""))
            repo_norm = norm_repo(s.get("repo_url", ""))
            if not r_norm or not repo_norm:
                continue
            secret_material = f"{r_norm}::{repo_norm}"
            lookup_id = hashlib.sha256(f"lookup::{secret_material}".encode("utf-8")).hexdigest()[:24]
            enc = encrypt_json_payload(s, secret_material)
            (STUDENTS_ENC_DIR / f"{lookup_id}.json").write_text(json.dumps(enc), encoding="utf-8")
            count += 1
    info["studentRecordsEncrypted"] = count

    pw = _load_env_password()
    teacher_out = DATA_DIR / "teacher.enc.json"
    if pw:
        bundle = {
            "generated_at": summary.get("generated_at", ""),
            "weights": summary.get("effective_weights_active", {}),
            "uniform_adjustment": summary.get("uniform_adjustment", 0.0),
            "adjustment_rule": summary.get("adjustment_rule", ""),
            "task03_status": summary.get("task03_status", ""),
            "plagiarism_matches": summary.get("plagiarism_matches", []),
            "section_c": sec_c,
            "section_d": sec_d,
        }
        teacher_out.write_text(json.dumps(encrypt_json_payload(bundle, pw)), encoding="utf-8")
        info["teacherEncrypted"] = True
    else:
        teacher_out.write_text(
            json.dumps({"status": "not_configured", "message": "Set TEACHER_PASSWORD in .env and rebuild."}),
            encoding="utf-8",
        )

    # Verify zero plaintext student names or password leaked into encrypted outputs
    blob = teacher_out.read_text(encoding="utf-8")
    for sf in STUDENTS_ENC_DIR.glob("*.json"):
        blob += sf.read_text(encoding="utf-8")
    if pw and pw in blob:
        raise RuntimeError("Security assertion failed: password appeared in output!")
    for nm in sample_names:
        if len(nm) >= 5 and nm in blob:
            raise RuntimeError(f"Security assertion failed: plaintext name {nm!r} appeared in output!")

    return info


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    catalog = build_catalog()
    (DATA_DIR / "catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")

    formula = build_formula_metadata()
    (DATA_DIR / "formula.json").write_text(json.dumps(formula, indent=2), encoding="utf-8")

    breakdown = build_marks_breakdown(formula)
    (DATA_DIR / "marks-breakdown.json").write_text(json.dumps(breakdown, indent=2), encoding="utf-8")

    enc = build_encrypted_bundles()
    print(f"Catalog built ({len(catalog)} roots). Slides converted to data/slides/.")
    print(f"Encrypted student records: {enc['studentRecordsEncrypted']}. Teacher bundle encrypted: {enc['teacherEncrypted']}.")


if __name__ == "__main__":
    main()
