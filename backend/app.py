from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from database.db import db

# Import models so SQLAlchemy knows all database tables
from models import User, Transaction, Budget, Goal

# Import route blueprints
from routes.auth import auth_bp
from routes.transactions import transactions_bp
from routes.budgets import budgets_bp
from routes.goals import goals_bp


app = Flask(__name__)


# Application configuration
app.config.from_object(Config)


# Session security settings
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False  # Development only


# Allow requests from the local frontend
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "http://127.0.0.1:5500",
                "http://localhost:5500"
            ]
        }
    },
    supports_credentials=True
)


# Initialize database
db.init_app(app)


# Register authentication routes
app.register_blueprint(auth_bp)


# Register transaction routes
app.register_blueprint(transactions_bp)


# Register budget routes
app.register_blueprint(budgets_bp)


# Register goals routes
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


# Initialize database tables
@app.route("/api/init-db", methods=["POST"])
def initialize_database():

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


# Run application
if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )