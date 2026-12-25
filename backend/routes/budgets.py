from flask import Blueprint, request, jsonify, session
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from decimal import Decimal, InvalidOperation
from datetime import datetime, date

from database.db import db
from models.budget import Budget
from models.transaction import Transaction


budgets_bp = Blueprint("budgets", __name__, url_prefix="/api/budgets")


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_user_id():
    return session.get("user_id")


def serialize_budget(budget, spent):
    amount = Decimal(str(budget.amount))
    spent = Decimal(str(spent))

    remaining = amount - spent

    percentage = (
        float((spent / amount) * 100)
        if amount > 0 else 0
    )

    return {
        "id": budget.id,
        "category": budget.category,
        "amount": float(amount),
        "month": budget.month.strftime("%Y-%m"),
        "spent_amount": float(spent),
        "remaining_amount": float(remaining),
        "percentage_used": round(percentage, 2)
    }


def calculate_spent(user_id, category, month):
    start_date = month.replace(day=1)

    if month.month == 12:
        end_date = date(month.year + 1, 1, 1)
    else:
        end_date = date(month.year, month.month + 1, 1)

    spent = db.session.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.transaction_type == "expense",
        Transaction.category == category,
        Transaction.transaction_date >= start_date,
        Transaction.transaction_date < end_date
    ).scalar()

    return Decimal(str(spent))


# --------------------------------------------------
# GET ALL BUDGETS
# --------------------------------------------------

@budgets_bp.route("", methods=["GET"])
def get_budgets():

    user_id = get_user_id()

    if not user_id:
        return jsonify({"message": "Please log in first."}), 401

    try:
        month_filter = request.args.get("month")

        query = Budget.query.filter_by(user_id=user_id)

        if month_filter:
            try:
                selected_month = datetime.strptime(
                    month_filter, "%Y-%m"
                ).date().replace(day=1)

            except ValueError:
                return jsonify({
                    "message": "Invalid month format. Use YYYY-MM."
                }), 400

            query = query.filter_by(month=selected_month)

        budgets = query.order_by(Budget.month.desc()).all()

        result = []

        for budget in budgets:
            spent = calculate_spent(
                user_id,
                budget.category,
                budget.month
            )

            result.append(
                serialize_budget(budget, spent)
            )

        return jsonify({
            "budgets": result
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to retrieve budgets."
        }), 500


# --------------------------------------------------
# CREATE BUDGET
# --------------------------------------------------

@budgets_bp.route("", methods=["POST"])
def create_budget():

    user_id = get_user_id()

    if not user_id:
        return jsonify({"message": "Please log in first."}), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    category = data.get("category")
    amount = data.get("amount")
    month = data.get("month")

    if not isinstance(category, str) or not category.strip():
        return jsonify({
            "message": "Category is required."
        }), 400

    category = category.strip()

    if len(category) > 50:
        return jsonify({
            "message": "Category cannot exceed 50 characters."
        }), 400

    if amount is None:
        return jsonify({
            "message": "Budget amount is required."
        }), 400

    try:
        budget_amount = Decimal(str(amount))

        if not budget_amount.is_finite():
            raise InvalidOperation

        if budget_amount <= 0:
            return jsonify({
                "message": "Budget amount must be greater than zero."
            }), 400

        if budget_amount > Decimal("9999999999.99"):
            return jsonify({
                "message": "Budget amount is too large."
            }), 400

        if budget_amount.as_tuple().exponent < -2:
            return jsonify({
                "message": "Budget amount can have at most 2 decimal places."
            }), 400

    except (InvalidOperation, ValueError, TypeError):
        return jsonify({
            "message": "Enter a valid budget amount."
        }), 400

    try:
        budget_month = datetime.strptime(
            month, "%Y-%m"
        ).date().replace(day=1)

    except (ValueError, TypeError):
        return jsonify({
            "message": "Select a valid budget month."
        }), 400

    try:
        existing_budget = Budget.query.filter_by(
            user_id=user_id,
            category=category,
            month=budget_month
        ).first()

        if existing_budget:
            return jsonify({
                "message": "A budget already exists for this category and month."
            }), 409

        new_budget = Budget(
            user_id=user_id,
            category=category,
            amount=budget_amount,
            month=budget_month
        )

        db.session.add(new_budget)
        db.session.commit()

        spent = calculate_spent(
            user_id,
            category,
            budget_month
        )

        return jsonify({
            "message": "Budget created successfully!",
            "budget": serialize_budget(new_budget, spent)
        }), 201

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to create budget."
        }), 500


# --------------------------------------------------
# DELETE BUDGET
# --------------------------------------------------

@budgets_bp.route("/<int:budget_id>", methods=["DELETE"])
def delete_budget(budget_id):

    user_id = get_user_id()

    if not user_id:
        return jsonify({"message": "Please log in first."}), 401

    try:
        budget = Budget.query.filter_by(
            id=budget_id,
            user_id=user_id
        ).first()

        if not budget:
            return jsonify({
                "message": "Budget not found."
            }), 404

        db.session.delete(budget)
        db.session.commit()

        return jsonify({
            "message": "Budget deleted successfully!"
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to delete budget."
        }), 500