"""
predict_input.py  
--------------------------
Give the TRAINED MODELS a case and let them decide.

This script does NOT read any dataset or CSV file. It only loads the two
trained model files that train_full_model.py saved in datasets/models/:
    best_model.joblib       (Random Forest  - learned from the labels)
    isolation_forest.joblib (Isolation Forest - looks for unusual rows)

Three ways to use it:
  1) type your own numbers (32 questions)
  2) try a RANDOM real MALICIOUS case  (a different one each time)
  3) try a RANDOM real NORMAL case     (a different one each time)

The cases in option 2 and 3 are real cases that the models NEVER trained on.
They are stored inside this script, so no data file is opened. For these
cases we know the true answer, so the script also tells you whether the
model was right or wrong.

Run (after train_full_model.py):  python predict_input.py
"""
import random
from pathlib import Path

import joblib
import pandas as pd

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
BEST_MODEL_PATH = MODELS_DIR / "best_model.joblib"
ISOLATION_PATH = MODELS_DIR / "isolation_forest.joblib"

# Short plain-English meaning of each feature (taken from the column names).
DESCRIPTIONS = {
    "logon_count": "number of logons",
    "logon_after_hours": "logons outside working hours",
    "logon_weekend": "logons on the weekend",
    "logon_distinct_pcs": "number of different computers used",
    "usb_connects": "USB drive connections",
    "usb_after_hours": "USB connections outside working hours",
    "file_count": "number of files copied/accessed",
    "file_after_hours": "files copied/accessed outside working hours",
    "file_exe": "executable (.exe) files",
    "email_count": "number of emails sent",
    "email_size": "total size of emails",
    "email_external": "emails sent to outside addresses",
    "email_attachments": "number of email attachments",
}

# Real cases the models never trained on. Any feature not listed is 0.
# MALICIOUS_CASES: 8 of the 12 are caught by the model and 4 are missed, which
# mirrors how the model really does (it finds about two thirds of attacks).
MALICIOUS_CASES = [
    {'logon_count': 3, 'logon_after_hours': 1, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'usb_after_hours': 1, 'email_count': 9, 'email_size': 279917, 'email_external': 2, 'email_attachments': 9, 'logon_count_z': 2.92, 'logon_after_hours_z': 10, 'usb_connects_z': 6.67, 'usb_after_hours_z': 6.67, 'file_count_z': -0.07, 'file_after_hours_z': -0.07, 'email_count_z': 0.29, 'email_size_z': 0.47, 'email_external_z': -0.93, 'email_attachments_z': 0.29, 'usb_connects_7d': 3, 'usb_after_hours_7d': 3, 'file_count_7d': 5, 'logon_after_hours_7d': 2, 'email_external_7d': 26},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 2, 'file_count': 4, 'email_count': 10, 'email_size': 331934, 'email_external': 7, 'email_attachments': 10, 'usb_connects_z': 0.03, 'file_count_z': 0.99, 'file_exe_z': -0.08, 'email_count_z': 1.86, 'email_size_z': 2.03, 'email_external_z': 1.06, 'email_attachments_z': 1.86, 'usb_connects_7d': 8, 'file_count_7d': 16, 'email_external_7d': 25},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'usb_connects': 4, 'file_count': 2, 'email_count': 15, 'email_size': 452842, 'email_external': 7, 'email_attachments': 15, 'logon_count_z': 0.5, 'logon_weekend_z': -0.41, 'usb_connects_z': 2.04, 'file_count_z': 0.05, 'file_exe_z': -0.11, 'email_count_z': 0.29, 'email_size_z': 0.33, 'email_external_z': -0.11, 'email_attachments_z': 0.29, 'usb_connects_7d': 13, 'file_count_7d': 10, 'email_external_7d': 34},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'file_count': 2, 'email_count': 3, 'email_size': 93427, 'email_external': 2, 'email_attachments': 3, 'usb_connects_z': -0.79, 'file_count_z': 0.05, 'file_exe_z': -0.14, 'email_count_z': -0.01, 'email_size_z': 0.13, 'email_external_z': 0.62, 'email_attachments_z': -0.01, 'usb_connects_7d': 25, 'file_count_7d': 26, 'email_external_7d': 9},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 2, 'file_count': 3, 'email_count': 1, 'email_size': 52143, 'email_attachments': 1, 'usb_connects_z': -0.04, 'usb_after_hours_z': -0.14, 'file_count_z': 0.56, 'file_after_hours_z': -0.19, 'file_exe_z': -0.06, 'email_count_z': 0.2, 'email_size_z': 2.49, 'email_external_z': -0.83, 'email_attachments_z': 0.2, 'usb_connects_7d': 14, 'usb_after_hours_7d': 1, 'file_count_7d': 10, 'email_external_7d': 2},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'email_count': 9, 'email_size': 249392, 'email_external': 7, 'email_attachments': 9, 'usb_connects_z': -0.95, 'usb_after_hours_z': -0.06, 'file_count_z': -1.04, 'file_exe_z': -0.15, 'email_count_z': 0.18, 'email_size_z': -0.27, 'email_external_z': 0.82, 'email_attachments_z': 0.18, 'usb_connects_7d': 24, 'file_count_7d': 22, 'email_external_7d': 34},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'email_count': 1, 'email_size': 30570, 'email_external': 1, 'email_attachments': 1, 'usb_connects_z': -1.1, 'file_count_z': -1.18, 'file_exe_z': -0.08, 'email_count_z': -0.15, 'email_size_z': 0, 'email_external_z': 0.8, 'email_attachments_z': -0.15, 'usb_connects_7d': 11, 'file_count_7d': 16, 'email_external_7d': 9},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 7, 'file_count': 7, 'email_count': 3, 'email_size': 68110, 'email_external': 3, 'email_attachments': 3, 'usb_connects_z': 3.87, 'file_count_z': 2.46, 'file_exe_z': -0.13, 'email_count_z': -0.02, 'email_size_z': -1.07, 'email_external_z': 1.56, 'email_attachments_z': -0.02, 'usb_connects_7d': 20, 'file_count_7d': 25, 'email_external_7d': 12},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 3, 'file_count': 5, 'email_count': 10, 'email_size': 280750, 'email_external': 4, 'email_attachments': 10, 'usb_connects_z': 1.1, 'file_count_z': 1.54, 'file_exe_z': -0.08, 'email_count_z': 1.94, 'email_size_z': 0.56, 'email_external_z': -0.13, 'email_attachments_z': 1.94, 'usb_connects_7d': 16, 'file_count_7d': 24, 'email_external_7d': 39},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 4, 'file_count': 2, 'email_count': 1, 'email_size': 44897, 'email_attachments': 1, 'usb_connects_z': 2.08, 'file_count_z': -0.01, 'file_exe_z': -0.12, 'email_count_z': 0.19, 'email_size_z': 1.32, 'email_external_z': -0.67, 'email_attachments_z': 0.19, 'usb_connects_7d': 18, 'file_count_7d': 12, 'email_external_7d': 2},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'usb_connects': 7, 'file_count': 7, 'email_count': 14, 'email_size': 451365, 'email_external': 10, 'email_attachments': 14, 'logon_count_z': 0.5, 'logon_weekend_z': -0.42, 'usb_connects_z': 4.9, 'file_count_z': 2.74, 'file_exe_z': -0.1, 'email_count_z': -0.13, 'email_size_z': 0.3, 'email_external_z': 0.67, 'email_attachments_z': -0.13, 'usb_connects_7d': 24, 'file_count_7d': 25, 'email_external_7d': 60},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 2, 'file_count': 4, 'email_count': 9, 'email_size': 292861, 'email_attachments': 9, 'usb_connects_z': 0, 'file_count_z': 1, 'file_exe_z': -0.08, 'email_count_z': 0.27, 'email_size_z': 0.89, 'email_external_z': -1.71, 'email_attachments_z': 0.27, 'usb_connects_7d': 15, 'file_count_7d': 18, 'email_external_7d': 23},
]

NORMAL_CASES = [
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'email_count': 1, 'email_size': 47273, 'email_external': 1, 'email_attachments': 1, 'usb_connects_z': -1.18, 'file_count_z': -1.13, 'file_exe_z': -0.12, 'email_count_z': 0.15, 'email_size_z': 1.46, 'email_external_z': 1.02, 'email_attachments_z': 0.15, 'usb_connects_7d': 10, 'file_count_7d': 20, 'email_external_7d': 4},
    {'logon_count': 2, 'logon_after_hours': 1, 'logon_distinct_pcs': 1, 'email_count': 9, 'email_size': 234877, 'email_external': 2, 'email_attachments': 9, 'logon_count_z': 1.61, 'logon_after_hours_z': 2.12, 'logon_weekend_z': -0.4, 'logon_distinct_pcs_z': -0.26, 'usb_connects_z': -0.61, 'file_count_z': -0.49, 'file_exe_z': -0.12, 'email_count_z': 0.28, 'email_size_z': -0.33, 'email_external_z': -0.37, 'email_attachments_z': 0.28, 'logon_after_hours_7d': 2, 'email_external_7d': 19},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'email_count': 1, 'email_size': 21056, 'email_attachments': 1, 'email_count_z': 0.19, 'email_size_z': -0.74, 'email_external_z': -0.9, 'email_attachments_z': 0.19, 'email_external_7d': 4},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'usb_connects': 3, 'email_count': 11, 'email_size': 353419, 'email_external': 8, 'email_attachments': 11, 'logon_count_z': 0.43, 'logon_distinct_pcs_z': -0.22, 'usb_connects_z': 2.24, 'file_count_z': -0.49, 'file_exe_z': -0.11, 'email_count_z': 0.27, 'email_size_z': 0.73, 'email_external_z': 1.37, 'email_attachments_z': 0.27, 'usb_connects_7d': 12, 'file_count_7d': 13, 'email_external_7d': 33},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'usb_connects': 2, 'file_count': 1, 'email_count': 10, 'email_size': 299647, 'email_external': 3, 'email_attachments': 10, 'logon_count_z': 0.57, 'logon_distinct_pcs_z': -0.19, 'usb_connects_z': 2.3, 'file_count_z': -0.36, 'email_count_z': 0.29, 'email_size_z': 0.22, 'email_external_z': -0.72, 'email_attachments_z': 0.29, 'usb_connects_7d': 3, 'file_count_7d': 7, 'email_external_7d': 32},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'email_count': 1, 'email_size': 32999, 'email_attachments': 1, 'email_count_z': 0.17, 'email_size_z': 0.21, 'email_external_z': -1.06, 'email_attachments_z': 0.17, 'email_external_7d': 3},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'email_count': 10, 'email_size': 313446, 'email_external': 4, 'email_attachments': 10, 'logon_count_z': -0.02, 'logon_distinct_pcs_z': -0.57, 'usb_connects_z': -1.19, 'file_count_z': -0.89, 'file_exe_z': -0.08, 'email_count_z': -2.54, 'email_size_z': -1.6, 'email_external_z': -0.8, 'email_attachments_z': -2.54, 'usb_connects_7d': 7, 'file_count_7d': 13, 'email_external_7d': 51},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'email_count': 3, 'email_size': 72408, 'email_attachments': 3, 'email_count_z': 0.21, 'email_size_z': -0.75, 'email_external_z': -1.6, 'email_attachments_z': 0.21, 'email_external_7d': 12},
    {'logon_count': 1, 'logon_distinct_pcs': 1, 'email_count': 1, 'email_size': 27174, 'email_attachments': 1, 'email_count_z': 0.19, 'email_size_z': -0.16, 'email_external_z': -1.03, 'email_attachments_z': 0.19, 'email_external_7d': 1},
    {'logon_count': 2, 'logon_after_hours': 1, 'logon_distinct_pcs': 1, 'usb_connects': 9, 'file_count': 27, 'email_count': 17, 'email_size': 522274, 'email_external': 11, 'email_attachments': 17, 'logon_count_z': 0.11, 'logon_after_hours_z': 0.98, 'logon_weekend_z': -0.46, 'logon_distinct_pcs_z': -0.5, 'usb_connects_z': 0.55, 'usb_after_hours_z': -0.22, 'file_count_z': 0.95, 'file_after_hours_z': -0.11, 'file_exe_z': -0.39, 'email_count_z': -0.16, 'email_size_z': 0.02, 'email_external_z': 0.43, 'email_attachments_z': -0.16, 'usb_connects_7d': 59, 'usb_after_hours_7d': 1, 'file_count_7d': 177, 'file_exe_7d': 1, 'logon_after_hours_7d': 5, 'email_external_7d': 59},
    {'logon_count': 2, 'logon_distinct_pcs': 1, 'usb_connects': 1, 'file_count': 8, 'email_count': 9, 'email_size': 266221, 'email_external': 2, 'email_attachments': 9, 'logon_count_z': -0.13, 'logon_after_hours_z': -0.49, 'logon_weekend_z': -0.12, 'logon_distinct_pcs_z': -0.4, 'usb_connects_z': -0.04, 'usb_after_hours_z': -0.32, 'file_count_z': 1.33, 'file_after_hours_z': -0.32, 'file_exe_z': -0.17, 'email_count_z': 0.27, 'email_size_z': 0.12, 'email_external_z': -1.06, 'email_attachments_z': 0.27, 'usb_connects_7d': 3, 'file_count_7d': 16, 'email_external_7d': 38},
    {'logon_count': 2, 'logon_after_hours': 1, 'logon_distinct_pcs': 1, 'email_count': 14, 'email_size': 412109, 'email_external': 9, 'email_attachments': 14, 'logon_count_z': 1.57, 'logon_after_hours_z': 1.84, 'logon_weekend_z': -0.08, 'logon_distinct_pcs_z': -0.25, 'email_count_z': 0.34, 'email_size_z': 0.16, 'email_external_z': 0.64, 'email_attachments_z': 0.34, 'logon_after_hours_7d': 1, 'email_external_7d': 57},
]


# Cases are dealt like shuffled cards: every case is used once before any repeats.
_decks = {"malicious": [], "normal": []}


def next_case(kind: str) -> dict:
    pool = MALICIOUS_CASES if kind == "malicious" else NORMAL_CASES
    if not _decks[kind]:                       # deck empty -> shuffle a fresh one
        _decks[kind] = random.sample(pool, len(pool))
    return _decks[kind].pop()


def describe(name: str) -> str:
    if name.endswith("_z"):
        base = name[:-2]
        return f"how unusual '{DESCRIPTIONS.get(base, base)}' is for THIS user (0 = normal for them, 3+ = very unusual)"
    if name.endswith("_7d"):
        base = name[:-3]
        return f"total of '{DESCRIPTIONS.get(base, base)}' over the last 7 days"
    return DESCRIPTIONS.get(name, name)


def ask_number(name: str) -> float | None:
    """Ask for one value. Enter = 0. Returns None if the user types 'rest'."""
    while True:
        text = input(f"  {name}  ({describe(name)}) [0]: ").strip().lower()
        if text == "":
            return 0.0
        if text == "rest":
            return None
        try:
            return float(text)
        except ValueError:
            print("    please type a number, press Enter for 0, or type 'rest' to set all remaining to 0")


def ask_all_values(features: list) -> dict:
    print("\n  Type a number for each question. Press Enter for 0.")
    print("  Type 'rest' to set ALL remaining questions to 0 and predict.\n")
    values = {}
    groups = [
        ("TODAY'S ACTIVITY", [f for f in features if not f.endswith(("_z", "_7d"))]),
        ("HOW UNUSUAL TODAY IS FOR THIS USER (z-scores)", [f for f in features if f.endswith("_z")]),
        ("LAST 7 DAYS", [f for f in features if f.endswith("_7d")]),
    ]
    for title, names in groups:
        print(f"  --- {title} ---")
        for name in names:
            value = ask_number(name)
            if value is None:                     # user typed 'rest'
                for f in features:
                    values.setdefault(f, 0.0)
                return values
            values[name] = value
    return values


def predict(bundle, iso_bundle, values: dict, actual=None):
    """Send the values to the trained models and print their answers.
    actual (optional) = the true answer of a stored case: 'MALICIOUS' or 'NORMAL'."""
    features = bundle["features"]
    X = pd.DataFrame([[float(values.get(f, 0.0)) for f in features]], columns=features)

    shown = [(k, v) for k, v in values.items() if float(v) != 0][:8]       # the case's non-zero values (first 8)
    print("  Case values (not listed = 0): " + ", ".join(f"{k}={v:g}" for k, v in shown))

    prob = bundle["model"].predict_proba(X)[0, 1]
    verdict = "MALICIOUS" if prob >= 0.5 else "NORMAL"
    print("\n  ================ MODEL ANSWER ================")
    print(f"  {bundle['name']:<32}: {verdict}   (malicious probability = {prob:.1%})")

    if iso_bundle is not None:
        iso = iso_bundle["model"]
        flagged = iso.predict(X)[0] == -1
        score = -iso.score_samples(X)[0]
        print(f"  {iso_bundle['name']:<32}: {'ANOMALY (unusual)' if flagged else 'looks usual'}"
              f"   (anomaly score = {score:.3f}, higher = more unusual)")

    if actual is not None:
        right = "RIGHT" if verdict == actual else "WRONG"
        print(f"  This case is really            : {actual}   -> Random Forest was {right}")
    print("  ==============================================")


def main():
    if not BEST_MODEL_PATH.exists():
        print("Trained model not found. Run train_full_model.py first.")
        return
    bundle = joblib.load(BEST_MODEL_PATH)                       # trained model + its 32 column names
    iso_bundle = joblib.load(ISOLATION_PATH) if ISOLATION_PATH.exists() else None
    features = bundle["features"]
    print(f"Loaded trained models: {bundle['name']}" +
          (f" + {iso_bundle['name']}" if iso_bundle else "") + f"  ({len(features)} features)")
    print("Everything is predicted by the trained models. No dataset is read.")

    while True:
        print("\n1) type values and predict   2) random real MALICIOUS case"
              "   3) random real NORMAL case   q) quit")
        choice = input("choose> ").strip().lower()
        if choice == "1":
            predict(bundle, iso_bundle, ask_all_values(features))
        elif choice == "2":
            print("  A random real MALICIOUS case (changes every time):")
            predict(bundle, iso_bundle, next_case("malicious"), actual="MALICIOUS")
        elif choice == "3":
            print("  A random real NORMAL case (changes every time):")
            predict(bundle, iso_bundle, next_case("normal"), actual="NORMAL")
        elif choice in ("q", "quit", "exit"):
            break
        else:
            print("  please type 1, 2, 3 or q")


if __name__ == "__main__":
    main()