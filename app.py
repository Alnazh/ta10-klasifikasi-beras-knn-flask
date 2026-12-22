from flask import Flask, jsonify, render_template, request

from formatting import fixed, number, percent
from model import CLASS_NAMES, RiceClassifier

app = Flask(__name__)
app.add_template_filter(number, "num")
app.add_template_filter(percent, "pct")
app.add_template_filter(fixed, "fix")

classifier = RiceClassifier()
summary = classifier.summary()


@app.context_processor
def shared_context():
    return {"summary": summary, "classes": CLASS_NAMES}


@app.get("/")
def home():
    return render_template("home.html")


@app.get("/prediksi")
def predict_page():
    return render_template("predict.html")


@app.get("/model")
def model_page():
    return render_template("model.html")


@app.get("/performa")
def performance():
    return render_template("performance.html")


@app.get("/dataset")
def dataset():
    return render_template("dataset.html")


@app.post("/api/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    try:
        result = classifier.predict(payload)
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    return render_template("result.html", r=result)


if __name__ == "__main__":
    app.run(debug=True)
