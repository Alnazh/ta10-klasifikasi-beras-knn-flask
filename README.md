# BerasLens - Klasifikasi Beras Cammeo vs Osmancik (KNN)

![Python](https://img.shields.io/badge/Python-3.10+-blue?style=flat-square&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.1-black?style=flat-square&logo=flask)
![scikit-learn](https://img.shields.io/badge/scikit--learn-KNN-orange?style=flat-square&logo=scikit-learn)
![Akurasi](https://img.shields.io/badge/Akurasi-91.86%25-yellowgreen?style=flat-square)
![K](https://img.shields.io/badge/K%20terbaik-7-yellowgreen?style=flat-square)

Aplikasi web berbasis Flask untuk membedakan butir beras **Cammeo** dan **Osmancik** dari tujuh ciri bentuknya, menggunakan algoritma **K-Nearest Neighbors (KNN)**. Hasil prediksi tidak hanya berupa jenis beras dan peluangnya, tetapi juga **alasan keputusannya**: tujuh tetangga terdekat, perbandingan tiap ciri, dan uji kestabilan terhadap nilai K. Proyek ini adalah Tugas Akhir 10 (TA-10) mata kuliah Pembelajaran Mesin.

---

## Fitur Aplikasi

- **Prediksi Jenis Beras** - isi tujuh ciri butir beras atau pakai tombol contoh (Cammeo, Osmancik, dan Butir di batas)
- **Peluang dan Tingkat Keyakinan** - peluang tiap jenis disertai label Sangat yakin, Cukup yakin, atau Tipis
- **Penjelasan Keputusan** - alasan hasil prediksi dalam bahasa sederhana
- **Detail Tujuh Tetangga** - jenis, jarak, dan nilai ketujuh ciri tiap tetangga dibandingkan dengan input
- **Perbandingan Tiap Ciri** - posisi nilai input terhadap rata-rata Cammeo dan Osmancik
- **Uji Kestabilan K** - hasil prediksi diulang untuk K = 1, 3, 5, sampai 15
- **Halaman Model, Performa, dan Dataset** - cara kerja KNN, grafik pemilihan K, Confusion Matrix, dan ringkasan data
- **Tampilan Responsif** - nyaman di HP dan desktop, dengan mode terang dan gelap

---

## Halaman

| Halaman | Alamat | Isi |
|---|---|---|
| Beranda | `/` | Ringkasan model dan pengenalan kedua jenis beras |
| Prediksi | `/prediksi` | Formulir input dan hasil prediksi yang detail |
| Model | `/model` | Cara kerja KNN, rumus jarak, penyamaan skala, dan grafik pemilihan K |
| Performa | `/performa` | Akurasi, Confusion Matrix, dan Classification Report |
| Dataset | `/dataset` | Jumlah data, tujuh ciri, dan perbandingan rata-rata tiap jenis |

---

## Teknologi

| Komponen | Teknologi |
|---|---|
| Backend | Flask 3.1 |
| Machine Learning | scikit-learn (KNeighborsClassifier, StandardScaler) |
| Data Processing | Pandas, NumPy |
| Frontend | HTML (Jinja2), CSS, JavaScript |
| Eksperimen | Google Colab (notebook .ipynb) |
| Deployment | PythonAnywhere |

---

## Dataset

- **Sumber:** [Kaggle - Rice Dataset (Cammeo and Osmancik)](https://www.kaggle.com/datasets/muratkokludataset/rice-dataset-commeo-and-osmancik)
- **Jumlah data:** 3.810 baris
- **Fitur input (7):** Area, Perimeter, Major_Axis_Length, Minor_Axis_Length, Eccentricity, Convex_Area, Extent
- **Target:** Class (0 = Cammeo, 1 = Osmancik)
- **Proporsi kelas:** 42,8% Cammeo (1.630 butir), 57,2% Osmancik (2.180 butir), cukup seimbang
- **Missing values:** 0
- **Baris duplikat:** 0

---

## Performa Model

Evaluasi pada 762 data uji (20% data, pembagian berstrata).

| Metrik | Nilai |
|---|---|
| Algoritma | K-Nearest Neighbors (K = 7, jarak Euclidean) |
| Accuracy | 91,86% |
| Error Rate | 8,14% |
| Precision / Recall Cammeo | 92,31% / 88,34% |
| Precision / Recall Osmancik | 91,56% / 94,50% |
| F1-Score Cammeo / Osmancik | 90,28% / 93,00% |
| Split Data | 80% Training (3.048) / 20% Testing (762) |
| Normalisasi | StandardScaler pada ketujuh fitur |

K = 7 dipilih karena error rate-nya paling rendah dari percobaan K = 1 sampai 40. Tanpa penyamaan skala, error rate terbaik hanya 12,07% (K = 3), sehingga StandardScaler terbukti penting untuk algoritma berbasis jarak seperti KNN.

> **Catatan:** nilai K dipilih memakai data uji, sehingga akurasi di atas bisa sedikit lebih baik dari kinerja pada data baru. Model sedikit lebih mudah mengenali Osmancik (recall 94,50%) daripada Cammeo (88,34%), kemungkinan karena data Osmancik lebih banyak dan bentuk kedua jenis mirip. Butir dengan suara tetangga tipis (misalnya 4 lawan 3) sebaiknya diperiksa ulang.

---

## Instalasi Lokal

### 1. Clone repository

```bash
git clone https://github.com/Alnazh/ta10-klasifikasi-beras-knn-flask.git
cd ta10-klasifikasi-beras-knn-flask
```

### 2. Buat virtual environment

```bash
python -m venv venv

# Windows (PowerShell, jika muncul error execution policy:
# Set-ExecutionPolicy -Scope Process Bypass)
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Jalankan aplikasi

```bash
python app.py
```

Buka browser di `http://127.0.0.1:5000`

---

## Struktur Project

```
ta10-klasifikasi-beras-knn-flask/
├── app.py                                # Entry point dan route Flask
├── model.py                              # Data, pelatihan KNN, evaluasi, prediksi, dan penjelasan
├── formatting.py                         # Format angka gaya Indonesia
├── TA-10_KNN_Rice_Cammeo_Osmancik.ipynb  # Notebook Colab: eksperimen dan evaluasi KNN
├── requirements.txt                      # Daftar dependensi Python
├── README.md
│
├── data/
│   └── rice.csv                          # Dataset 3.810 baris
│
├── templates/
│   ├── base.html                         # Kerangka halaman (menu dan footer)
│   ├── home.html                         # Beranda
│   ├── predict.html                      # Formulir prediksi
│   ├── result.html                       # Hasil prediksi yang detail
│   ├── model.html                        # Cara kerja model
│   ├── performance.html                  # Performa model
│   └── dataset.html                      # Informasi dataset
│
└── static/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── theme.js                      # Tema terang dan gelap
    │   ├── ui.js                         # Menu, tombol tema, dan animasi
    │   ├── charts.js                     # Grafik error rate
    │   └── predict.js                    # Formulir dan permintaan prediksi
    └── img/
        ├── hero.png
        └── favicon.svg
```

---

## Notebook dan Pelatihan Model

Model dilatih otomatis saat aplikasi dijalankan (pembagian data 80:20, StandardScaler, K terbaik dari percobaan K = 1 sampai 40), jadi tidak ada file model yang harus disimpan dan tidak bergantung pada versi library tertentu.

Alur eksperimen lengkap ada di notebook: **Load Data → Split → Scale → Cari K Optimal → Evaluasi → Prediksi Baru**. Untuk menjalankannya di Google Colab:

1. Buka `TA-10_KNN_Rice_Cammeo_Osmancik.ipynb` di Colab.
2. Unggah file dataset `Rice_Cammeo_Osmancik.xlsx` (dari zip dataset Kaggle) ke `/content/` lewat panel Files.
3. Jalankan semua sel (Run all).

---

## Cara Penggunaan

1. Buka halaman utama, lalu pergi ke halaman **Prediksi**
2. Isi ketujuh ciri butir beras (luas, keliling, sumbu utama, sumbu minor, kelonjongan, luas convex, dan extent), atau klik tombol **Contoh Cammeo**, **Contoh Osmancik**, atau **Butir di batas**
3. Klik **Prediksi sekarang**
4. Aplikasi menampilkan jenis beras, peluang, tingkat keyakinan, dan alasan keputusannya
5. Scroll ke bawah untuk melihat tabel tujuh tetangga terdekat, perbandingan tiap ciri, dan uji kestabilan K
6. Buka halaman **Model**, **Performa**, dan **Dataset** untuk memahami cara kerja dan kinerja model

---
