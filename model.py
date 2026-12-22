from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler

from formatting import number, percent

DATA_PATH = Path(__file__).parent / "data" / "rice.csv"
CLASS_NAMES = ["Cammeo", "Osmancik"]
MAX_K = 40
MAX_NEIGHBORS = 15
STABILITY_KS = [1, 3, 5, 7, 9, 11, 13, 15]

FEATURE_INFO = {
    "Area": ("Luas butir", "Jumlah piksel di dalam butir"),
    "Perimeter": ("Keliling", "Panjang tepi butir"),
    "Major_Axis_Length": ("Sumbu utama", "Panjang sumbu terpanjang butir"),
    "Minor_Axis_Length": ("Sumbu minor", "Panjang sumbu terpendek butir"),
    "Eccentricity": ("Kelonjongan", "Seberapa lonjong butir, nilainya 0 sampai 1"),
    "Convex_Area": ("Luas convex", "Luas cangkang convex yang membungkus butir"),
    "Extent": ("Extent", "Perbandingan luas butir dengan kotak pembatasnya"),
}


def error_curve(x_train, y_train, x_test, y_test):
    errors = []
    for k in range(1, MAX_K + 1):
        model = KNeighborsClassifier(n_neighbors=k).fit(x_train, y_train)
        errors.append(float(np.mean(model.predict(x_test) != y_test)))
    return errors


def join_names(names):
    return names[0] if len(names) == 1 else f"{', '.join(names[:-1])} dan {names[-1]}"


class RiceClassifier:
    def __init__(self):
        self.data = pd.read_csv(DATA_PATH)
        self.features = list(FEATURE_INFO)
        x = self.data[self.features]
        y = self.data["Class"].map({name: i for i, name in enumerate(CLASS_NAMES)})
        x_train, x_test, y_train, y_test = train_test_split(
            x, y, test_size=0.2, random_state=42, stratify=y
        )
        self.x_train = x_train.reset_index(drop=True)
        self.y_train = y_train.to_numpy()
        self.n_train, self.n_test = len(x_train), len(x_test)

        self.scaler = StandardScaler().fit(x_train)
        x_train_scaled = self.scaler.transform(x_train)
        x_test_scaled = self.scaler.transform(x_test)

        self.errors = error_curve(x_train_scaled, self.y_train, x_test_scaled, y_test)
        self.errors_raw = error_curve(x_train, self.y_train, x_test, y_test)
        self.k = int(np.argmin(self.errors)) + 1
        self.model = KNeighborsClassifier(n_neighbors=self.k).fit(x_train_scaled, self.y_train)

        y_pred = self.model.predict(x_test_scaled)
        self.accuracy = float(accuracy_score(y_test, y_pred))
        self.confusion = confusion_matrix(y_test, y_pred).tolist()
        self.report = classification_report(y_test, y_pred, target_names=CLASS_NAMES, output_dict=True)

        self.class_means = self.data.groupby("Class")[self.features].mean().loc[CLASS_NAMES]
        self.class_means_scaled = self.scaler.transform(self.class_means)
        self.bounds = self.data[self.features].agg(["min", "max"])

    def summary(self):
        counts = self.data["Class"].value_counts()
        features = [
            {
                "name": name,
                "label": FEATURE_INFO[name][0],
                "description": FEATURE_INFO[name][1],
                "min": float(self.bounds.loc["min", name]),
                "max": float(self.bounds.loc["max", name]),
                "means": [float(self.class_means.loc[c, name]) for c in CLASS_NAMES],
            }
            for name in self.features
        ]
        best_raw = min(self.errors_raw)
        return {
            "k": self.k,
            "accuracy": self.accuracy,
            "error": self.errors[self.k - 1],
            "error_raw": best_raw,
            "k_raw": self.errors_raw.index(best_raw) + 1,
            "n_data": len(self.data),
            "n_train": self.n_train,
            "n_test": self.n_test,
            "classes": CLASS_NAMES,
            "class_counts": [int(counts[c]) for c in CLASS_NAMES],
            "features": features,
            "errors": self.errors,
            "errors_raw": self.errors_raw,
            "confusion": self.confusion,
            "report": {
                c: {key: float(self.report[c][key]) for key in ("precision", "recall", "f1-score", "support")}
                for c in CLASS_NAMES
            },
        }

    def read_values(self, payload):
        values = []
        for name in self.features:
            label = FEATURE_INFO[name][0]
            try:
                value = float(payload.get(name))
            except (TypeError, ValueError):
                raise ValueError(f"{label} harus berupa angka.")
            if not np.isfinite(value) or value <= 0:
                raise ValueError(f"{label} harus lebih besar dari 0.")
            values.append(value)
        return values

    def compare_features(self, values, scaled_row):
        rows = []
        for j, name in enumerate(self.features):
            low, high = float(self.bounds.loc["min", name]), float(self.bounds.loc["max", name])
            position = lambda v: float(min(max((v - low) / (high - low), 0), 1) * 100)
            means = [float(self.class_means.loc[c, name]) for c in CLASS_NAMES]
            gaps = [abs(scaled_row[j] - self.class_means_scaled[i][j]) for i in range(2)]
            rows.append({
                "label": FEATURE_INFO[name][0],
                "value": values[j],
                "means": means,
                "z": float(scaled_row[j]),
                "closer": int(np.argmin(gaps)),
                "margin": float(abs(gaps[0] - gaps[1])),
                "position": position(values[j]),
                "positions": [position(m) for m in means],
                "outside": values[j] < low or values[j] > high,
            })
        return rows

    def stability(self, labels, final_index):
        rows = []
        for k in STABILITY_KS:
            votes = [int(np.sum(labels[:k] == i)) for i in range(2)]
            winner = int(np.argmax(votes))
            rows.append({"k": k, "label": CLASS_NAMES[winner], "tone": winner, "votes": votes,
                         "differs": winner != final_index, "final": k == self.k})
        return rows

    def explain(self, index, votes, distances, labels, features, stability):
        label, other = CLASS_NAMES[index], CLASS_NAMES[1 - index]
        k = self.k
        ratio = votes[index] / k
        shown = distances[:k]
        shown_labels = labels[:k]

        if ratio >= 0.85:
            level = "Sangat yakin"
            everyone = "Seluruh" if votes[index] == k else "Hampir semua"
            confidence = f"{everyone} tetangga sepakat, jadi model sangat yakin dengan hasil ini."
        elif ratio >= 0.7:
            level = "Cukup yakin"
            confidence = "Sebagian besar tetangga sepakat, tetapi masih ada beberapa yang berjenis lain."
        else:
            level = "Tipis"
            confidence = "Suaranya hampir seimbang. Butir ini berada di daerah campuran, jadi hasilnya perlu dicek ulang."

        mean_by_class = [
            float(shown[shown_labels == i].mean()) if np.any(shown_labels == i) else None for i in range(2)
        ]
        closeness = (
            f"Tetangga paling mirip berjarak {number(shown[0])} dan berjenis {CLASS_NAMES[shown_labels[0]]}. "
            f"Rata-rata jarak {k} tetangga adalah {number(float(shown.mean()))}."
        )
        if None not in mean_by_class:
            closeness += (
                f" Tetangga {label} rata-rata berjarak {number(mean_by_class[index])}, sedangkan tetangga "
                f"{other} rata-rata berjarak {number(mean_by_class[1 - index])}."
            )

        support = sorted((f for f in features if f["closer"] == index), key=lambda f: -f["margin"])
        against = sorted((f for f in features if f["closer"] != index), key=lambda f: -f["margin"])
        feature_text = f"{len(support)} dari {len(features)} ciri lebih dekat ke rata-rata {label}."
        if support:
            feature_text += f" Ciri yang paling mendukung: {join_names([f['label'] for f in support[:2]])}."
        if against:
            feature_text += f" Ciri yang justru lebih mirip {other}: {join_names([f['label'] for f in against[:2]])}."
        if len(support) < len(features) / 2:
            feature_text += (
                " Walau begitu, KNN menilai ketujuh ciri sekaligus lewat jarak, bukan satu per satu, "
                "sehingga keputusannya bisa berbeda dari perbandingan per ciri."
            )

        agree = sum(1 for row in stability if not row["differs"])
        stability_text = (
            f"Dengan nilai K ganjil dari 1 sampai {MAX_NEIGHBORS}, hasilnya tetap {label} pada "
            f"{agree} dari {len(stability)} percobaan."
        )
        changed = [str(row["k"]) for row in stability if row["differs"]]
        if changed:
            stability_text += f" Hasil berubah pada K = {join_names(changed)}, tanda bahwa butir ini dekat dengan batas kedua jenis."

        return {
            "level": level,
            "items": [
                ("Suara tetangga", f"{votes[index]} dari {k} tetangga terdekat berjenis {label} ({percent(ratio, 1)}). "
                                   f"KNN memakai suara terbanyak, jadi hasilnya {label}. {confidence}"),
                ("Seberapa dekat tetangganya", closeness),
                ("Perbandingan dengan rata-rata jenis", feature_text),
                ("Kestabilan hasil", stability_text),
            ],
        }

    def predict(self, payload):
        values = self.read_values(payload)
        scaled = self.scaler.transform(pd.DataFrame([values], columns=self.features))
        distances, indexes = self.model.kneighbors(scaled, n_neighbors=MAX_NEIGHBORS)
        distances, indexes = distances[0], indexes[0]
        labels = self.y_train[indexes]

        probabilities = [float(p) for p in self.model.predict_proba(scaled)[0]]
        index = int(np.argmax(probabilities))
        votes = [int(np.sum(labels[: self.k] == i)) for i in range(2)]

        neighbors = [
            {
                "rank": rank + 1,
                "label": CLASS_NAMES[int(labels[rank])],
                "tone": int(labels[rank]),
                "distance": float(distances[rank]),
                "values": [float(v) for v in self.x_train.iloc[indexes[rank]]],
            }
            for rank in range(self.k)
        ]
        features = self.compare_features(values, scaled[0])
        stability = self.stability(labels, index)
        explanation = self.explain(index, votes, distances, labels, features, stability)

        return {
            "label": CLASS_NAMES[index],
            "index": index,
            "k": self.k,
            "probabilities": probabilities,
            "votes": votes,
            "level": explanation["level"],
            "reasons": explanation["items"],
            "input_values": values,
            "feature_names": [FEATURE_INFO[n][0] for n in self.features],
            "neighbors": neighbors,
            "features": features,
            "stability": stability,
            "outside": [f["label"] for f in features if f["outside"]],
        }
