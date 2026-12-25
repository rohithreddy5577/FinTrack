import os
import hmac

from flask import Flask, jsonify, request
from flask_cors import CORS

from config import Config
from database.db import db

# Import models
from models import User, Transaction, Budget, Goal

# Import route blueprints
from routes.auth import auth_bp
from routes.transactions import transactions_bp
from routes.budgets import budgets_bp
from routes.goals import goals_bp


app = Flask(__name__)

# Application configuration
app.config.from_object(Config)


# Production environment
is_production = os.getenv("FLASK_ENV") == "production"


# Session security settings
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SECURE"] = is_production
app.config["SESSION_COOKIE_SAMESITE"] = (
    "None" if is_production else "Lax"
)


# Allowed frontend origins
allowed_origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
]

frontend_url = os.getenv("FRONTEND_URL")

if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))


# CORS configuration
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": allowed_origins
        }
    },
    supports_credentials=True
)


# Initialize database
db.init_app(app)


# Register routes
app.register_blueprint(auth_bp)
app.register_blueprint(transactions_bp)
app.register_blueprint(budgets_bp)
app.register_blueprint(goals_bp)


# Home route
@app.route("/")
def home():

    return jsonify({
        "application": "FinTrack",
        "message": "Welcome to FinTrack Backend!",
        "status": "Running"
    })


# Health check
@app.route("/api/health")
def health():

    return jsonify({
        "application": "FinTrack",
        "status": "Healthy"
    })


# Database connection test
@app.route("/api/db-test")
def database_test():

    try:
        with db.engine.connect() as connection:
            connection.exec_driver_sql("SELECT 1")

        return jsonify({
            "database": "Connected",
            "status": "Success"
        })

    except Exception:
        app.logger.exception("Database connection failed")

        return jsonify({
            "database": "Connection failed"
        }), 500


# Initialize database tables securely
@app.route("/api/init-db", methods=["POST"])
def initialize_database():

    expected_token = os.getenv("INIT_DB_TOKEN")
    received_token = request.headers.get("X-Init-Token", "")

    if not expected_token or not hmac.compare_digest(
        received_token, expected_token
    ):
        return jsonify({
            "message": "Unauthorized"
        }), 401

    try:
        db.create_all()

        return jsonify({
            "message": "Database tables created successfully!",
            "tables": [
                "users",
                "transactions",
                "budgets",
                "goals"
            ]
        })

    except Exception:
        app.logger.exception("Table creation failed")

        return jsonify({
            "message": "Database table creation failed."
        }), 500


# Run application locally
if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )