# ========================================
# FINTRACK - SAVINGS GOALS API
# ========================================

from flask import Blueprint, request, jsonify, session
from sqlalchemy.exc import SQLAlchemyError
from decimal import Decimal, InvalidOperation
from datetime import datetime

from database.db import db
from models.goal import Goal


goals_bp = Blueprint(
    "goals",
    __name__,
    url_prefix="/api/goals"
)


# ========================================
# HELPER FUNCTIONS
# ========================================

def get_user_id():
    return session.get("user_id")


def validate_amount(value, field_name, allow_zero=False):

    try:
        amount = Decimal(str(value))

        if not amount.is_finite():
            raise ValueError

        if amount < 0:
            raise ValueError

        if amount == 0 and not allow_zero:
            raise ValueError

        if amount > Decimal("9999999999.99"):
            raise ValueError

        if amount.as_tuple().exponent < -2:
            raise ValueError

        return amount

    except (InvalidOperation, ValueError, TypeError):
        raise ValueError(f"Enter a valid {field_name}.")


def validate_date(value):

    if not value:
        return None

    try:
        return datetime.strptime(value, "%Y-%m-%d").date()

    except (ValueError, TypeError):
        raise ValueError("Select a valid target date.")


def serialize_goal(goal):

    target = Decimal(str(goal.target_amount))
    saved = Decimal(str(goal.saved_amount))

    remaining = max(target - saved, Decimal("0.00"))

    percentage = (
        float((saved / target) * 100)
        if target > 0 else 0
    )

    return {
        "id": goal.id,
        "name": goal.name,
        "target_amount": float(target),
        "saved_amount": float(saved),
        "remaining_amount": float(remaining),
        "target_date": (
            goal.target_date.isoformat()
            if goal.target_date else None
        ),
        "percentage_completed": round(percentage, 2),
        "completed": saved >= target
    }


# ========================================
# GET ALL GOALS
# ========================================

@goals_bp.route("", methods=["GET"])
def get_goals():

    user_id = get_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        goals = Goal.query.filter_by(
            user_id=user_id
        ).order_by(
            Goal.created_at.desc()
        ).all()

        return jsonify({
            "goals": [
                serialize_goal(goal)
                for goal in goals
            ]
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to retrieve savings goals."
        }), 500


# ========================================
# CREATE GOAL
# ========================================

@goals_bp.route("", methods=["POST"])
def create_goal():

    user_id = get_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "message": "Goal name is required."
        }), 400

    name = name.strip()

    if len(name) > 100:
        return jsonify({
            "message": "Goal name cannot exceed 100 characters."
        }), 400

    try:

        target_amount = validate_amount(
            data.get("target_amount"),
            "target amount"
        )

        saved_amount = validate_amount(
            data.get("saved_amount", 0),
            "saved amount",
            allow_zero=True
        )

        if saved_amount > target_amount:
            return jsonify({
                "message": "Current savings cannot exceed the target amount."
            }), 400

        goal_date = validate_date(data.get("target_date"))

    except ValueError as error:

        return jsonify({
            "message": str(error)
        }), 400

    try:

        new_goal = Goal(
            user_id=user_id,
            name=name,
            target_amount=target_amount,
            saved_amount=saved_amount,
            target_date=goal_date
        )

        db.session.add(new_goal)
        db.session.commit()

        return jsonify({
            "message": "Savings goal created successfully!",
            "goal": serialize_goal(new_goal)
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to create savings goal."
        }), 500


# ========================================
# UPDATE GOAL
# ========================================

@goals_bp.route("/<int:goal_id>", methods=["PUT"])
def update_goal(goal_id):

    user_id = get_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    try:

        goal = Goal.query.filter_by(
            id=goal_id,
            user_id=user_id
        ).first()

        if not goal:
            return jsonify({
                "message": "Savings goal not found."
            }), 404

        name = data.get("name", goal.name)

        if not isinstance(name, str) or not name.strip():
            return jsonify({
                "message": "Goal name is required."
            }), 400

        name = name.strip()

        if len(name) > 100:
            return jsonify({
                "message": "Goal name cannot exceed 100 characters."
            }), 400

        target_amount = validate_amount(
            data.get("target_amount", goal.target_amount),
            "target amount"
        )

        saved_amount = validate_amount(
            data.get("saved_amount", goal.saved_amount),
            "saved amount",
            allow_zero=True
        )

        if saved_amount > target_amount:
            return jsonify({
                "message": "Current savings cannot exceed the target amount."
            }), 400

        if "target_date" in data:
            goal_date = validate_date(data["target_date"])
        else:
            goal_date = goal.target_date

        goal.name = name
        goal.target_amount = target_amount
        goal.saved_amount = saved_amount
        goal.target_date = goal_date

        db.session.commit()

        return jsonify({
            "message": "Savings goal updated successfully!",
            "goal": serialize_goal(goal)
        }), 200

    except ValueError as error:

        db.session.rollback()

        return jsonify({
            "message": str(error)
        }), 400

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to update savings goal."
        }), 500


# ========================================
# ADD SAVINGS
# ========================================

@goals_bp.route(
    "/<int:goal_id>/add-savings",
    methods=["POST"]
)
def add_savings(goal_id):

    user_id = get_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    try:

        amount = validate_amount(
            data.get("amount"),
            "savings amount"
        )

        goal = Goal.query.filter_by(
            id=goal_id,
            user_id=user_id
        ).first()

        if not goal:
            return jsonify({
                "message": "Savings goal not found."
            }), 404

        current_saved = Decimal(str(goal.saved_amount))
        target_amount = Decimal(str(goal.target_amount))

        new_saved_amount = current_saved + amount

        if new_saved_amount > target_amount:
            return jsonify({
                "message": "This amount exceeds your remaining goal target."
            }), 400

        goal.saved_amount = new_saved_amount

        db.session.commit()

        return jsonify({
            "message": "Savings added successfully!",
            "goal": serialize_goal(goal)
        }), 200

    except ValueError as error:

        db.session.rollback()

        return jsonify({
            "message": str(error)
        }), 400

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to add savings."
        }), 500


# ========================================
# DELETE GOAL
# ========================================

@goals_bp.route("/<int:goal_id>", methods=["DELETE"])
def delete_goal(goal_id):

    user_id = get_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        goal = Goal.query.filter_by(
            id=goal_id,
            user_id=user_id
        ).first()

        if not goal:
            return jsonify({
                "message": "Savings goal not found."
            }), 404

        db.session.delete(goal)
        db.session.commit()

        return jsonify({
            "message": "Savings goal deleted successfully!"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to delete savings goal."
        }), 500