import re

from flask import Blueprint, request, jsonify, session
from flask_bcrypt import Bcrypt
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from database.db import db
from models import User


auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

bcrypt = Bcrypt()


# ========================================
# HELPER FUNCTIONS
# ========================================

def get_user_response(user):
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email
    }


def validate_email(email):
    pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    return bool(re.match(pattern, email))


def get_logged_in_user():

    user_id = session.get("user_id")

    if not user_id:
        return None

    return db.session.get(User, user_id)


# ========================================
# REGISTER
# ========================================

@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")

    if not isinstance(full_name, str) or not isinstance(email, str) or not isinstance(password, str):
        return jsonify({
            "message": "Please provide valid registration details."
        }), 400

    full_name = full_name.strip()
    email = email.strip().lower()

    if not full_name or not email or not password:
        return jsonify({
            "message": "All fields are required."
        }), 400

    if len(full_name) > 100:
        return jsonify({
            "message": "Name must be 100 characters or fewer."
        }), 400

    if len(email) > 120 or not validate_email(email):
        return jsonify({
            "message": "Enter a valid email address."
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters."
        }), 400

    if len(password.encode("utf-8")) > 72:
        return jsonify({
            "message": "Password is too long."
        }), 400

    try:

        existing_user = User.query.filter_by(email=email).first()

        if existing_user:
            return jsonify({
                "message": "Email is already registered."
            }), 409

        password_hash = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        user = User(
            full_name=full_name,
            email=email,
            password_hash=password_hash
        )

        db.session.add(user)
        db.session.commit()

        return jsonify({
            "message": "Account created successfully!"
        }), 201

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "message": "Email is already registered."
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Registration failed. Please try again."
        }), 500


# ========================================
# LOGIN
# ========================================

@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email")
    password = data.get("password")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({
            "message": "Please provide valid login details."
        }), 400

    email = email.strip().lower()

    if not email or not password:
        return jsonify({
            "message": "Email and password are required."
        }), 400

    if len(email) > 120 or len(password.encode("utf-8")) > 72:
        return jsonify({
            "message": "Invalid email or password."
        }), 401

    try:

        user = User.query.filter_by(email=email).first()

        if not user or not bcrypt.check_password_hash(
            user.password_hash, password
        ):
            return jsonify({
                "message": "Invalid email or password."
            }), 401

        session.clear()
        session["user_id"] = user.id

        return jsonify({
            "message": "Login successful!",
            "user": get_user_response(user)
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Login failed. Please try again."
        }), 500


# ========================================
# CURRENT USER
# ========================================

@auth_bp.route("/me", methods=["GET"])
def current_user():

    try:

        user = get_logged_in_user()

        if not user:
            session.clear()

            return jsonify({
                "message": "Please log in."
            }), 401

        return jsonify({
            "user": get_user_response(user)
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to verify your session."
        }), 500


# ========================================
# UPDATE PROFILE
# ========================================

@auth_bp.route("/profile", methods=["PUT"])
def update_profile():

    user = get_logged_in_user()

    if not user:
        session.clear()

        return jsonify({
            "message": "Please log in."
        }), 401

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name")
    email = data.get("email")

    if not isinstance(full_name, str) or not isinstance(email, str):
        return jsonify({
            "message": "Please provide valid profile details."
        }), 400

    full_name = full_name.strip()
    email = email.strip().lower()

    if not full_name or not email:
        return jsonify({
            "message": "Name and email are required."
        }), 400

    if len(full_name) > 100:
        return jsonify({
            "message": "Name must be 100 characters or fewer."
        }), 400

    if len(email) > 120 or not validate_email(email):
        return jsonify({
            "message": "Enter a valid email address."
        }), 400

    try:

        existing_user = User.query.filter(
            User.email == email,
            User.id != user.id
        ).first()

        if existing_user:
            return jsonify({
                "message": "This email is already registered."
            }), 409

        user.full_name = full_name
        user.email = email

        db.session.commit()

        return jsonify({
            "message": "Profile updated successfully!",
            "user": get_user_response(user)
        }), 200

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "message": "This email is already registered."
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to update profile. Please try again."
        }), 500


# ========================================
# CHANGE PASSWORD
# ========================================

@auth_bp.route("/change-password", methods=["PUT"])
def change_password():

    user = get_logged_in_user()

    if not user:
        session.clear()

        return jsonify({
            "message": "Please log in."
        }), 401

    data = request.get_json(silent=True) or {}

    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if not isinstance(current_password, str) or not isinstance(new_password, str):
        return jsonify({
            "message": "Please provide valid password details."
        }), 400

    if not current_password or not new_password:
        return jsonify({
            "message": "Both password fields are required."
        }), 400

    if len(current_password.encode("utf-8")) > 72:
        return jsonify({
            "message": "Invalid current password."
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "message": "New password must contain at least 8 characters."
        }), 400

    if len(new_password.encode("utf-8")) > 72:
        return jsonify({
            "message": "New password is too long."
        }), 400

    try:

        if not bcrypt.check_password_hash(
            user.password_hash,
            current_password
        ):
            return jsonify({
                "message": "Current password is incorrect."
            }), 400

        if bcrypt.check_password_hash(
            user.password_hash,
            new_password
        ):
            return jsonify({
                "message": "New password must be different from the current password."
            }), 400

        user.password_hash = bcrypt.generate_password_hash(
            new_password
        ).decode("utf-8")

        db.session.commit()

        return jsonify({
            "message": "Password updated successfully!"
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to update password. Please try again."
        }), 500


# ========================================
# LOGOUT
# ========================================

@auth_bp.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully."
    }), 200