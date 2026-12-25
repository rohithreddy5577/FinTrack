
from flask import Blueprint, request, jsonify, session
from datetime import datetime
from decimal import Decimal, InvalidOperation
from sqlalchemy.exc import SQLAlchemyError

from database.db import db
from models.transaction import Transaction


transactions_bp = Blueprint(
    "transactions",
    __name__,
    url_prefix="/api/transactions"
)


# Get logged-in user's ID
def get_current_user_id():
    return session.get("user_id")


# Convert transaction into JSON-friendly dictionary
def transaction_to_dict(transaction):

    return {
        "id": transaction.id,
        "transaction_type": transaction.transaction_type,
        "title": transaction.title,
        "amount": float(transaction.amount),
        "category": transaction.category,
        "transaction_date": transaction.transaction_date.isoformat(),
        "payment_method": transaction.payment_method,
        "created_at": (
            transaction.created_at.isoformat()
            if transaction.created_at else None
        )
    }


# Validate transaction details
def validate_transaction_data(data):

    transaction_type = data.get("transaction_type")
    title = data.get("title")
    amount = data.get("amount")
    category = data.get("category")
    transaction_date = data.get("transaction_date")
    payment_method = data.get("payment_method")

    if transaction_type not in ["income", "expense"]:
        return None, "Select a valid transaction type."

    if not isinstance(title, str) or not title.strip():
        return None, "Transaction description is required."

    if len(title.strip()) > 150:
        return None, "Description cannot exceed 150 characters."

    if not isinstance(category, str) or not category.strip():
        return None, "Category is required."

    if len(category.strip()) > 50:
        return None, "Category cannot exceed 50 characters."

    try:

        amount = Decimal(str(amount))

        if not amount.is_finite() or amount <= 0:
            return None, "Amount must be greater than zero."

        if amount.as_tuple().exponent < -2:
            return None, "Amount can have at most two decimal places."

        if amount >= Decimal("10000000000"):
            return None, "Amount is too large."

    except (InvalidOperation, TypeError, ValueError):
        return None, "Enter a valid transaction amount."

    if not isinstance(transaction_date, str):
        return None, "Enter a valid transaction date."

    try:

        transaction_date = datetime.strptime(
            transaction_date,
            "%Y-%m-%d"
        ).date()

    except ValueError:
        return None, "Enter a valid transaction date."

    if payment_method is not None:

        if not isinstance(payment_method, str):
            return None, "Enter a valid payment method."

        payment_method = payment_method.strip()

        if len(payment_method) > 50:
            return None, "Payment method cannot exceed 50 characters."

    return {
        "transaction_type": transaction_type,
        "title": title.strip(),
        "amount": amount,
        "category": category.strip(),
        "transaction_date": transaction_date,
        "payment_method": payment_method
    }, None


# GET: Fetch current user's transactions
@transactions_bp.route("", methods=["GET"])
def get_transactions():

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        query = Transaction.query.filter_by(
            user_id=user_id
        )

        transaction_type = request.args.get("type")
        category = request.args.get("category")
        search = request.args.get("search")
        start_date = request.args.get("start_date")
        end_date = request.args.get("end_date")

        if transaction_type:

            if transaction_type not in ["income", "expense"]:
                return jsonify({
                    "message": "Invalid transaction type."
                }), 400

            query = query.filter_by(
                transaction_type=transaction_type
            )

        if category:
            query = query.filter_by(category=category)

        if search and search.strip():

            query = query.filter(
                Transaction.title.ilike(
                    f"%{search.strip()}%"
                )
            )

        if start_date:

            try:
                start_date = datetime.strptime(
                    start_date,
                    "%Y-%m-%d"
                ).date()

            except ValueError:
                return jsonify({
                    "message": "Invalid start date."
                }), 400

            query = query.filter(
                Transaction.transaction_date >= start_date
            )

        if end_date:

            try:
                end_date = datetime.strptime(
                    end_date,
                    "%Y-%m-%d"
                ).date()

            except ValueError:
                return jsonify({
                    "message": "Invalid end date."
                }), 400

            query = query.filter(
                Transaction.transaction_date <= end_date
            )

        if start_date and end_date and start_date > end_date:
            return jsonify({
                "message": "Start date cannot be after end date."
            }), 400

        transactions = query.order_by(
            Transaction.transaction_date.desc(),
            Transaction.id.desc()
        ).all()

        return jsonify({
            "transactions": [
                transaction_to_dict(item)
                for item in transactions
            ],
            "count": len(transactions)
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to fetch transactions."
        }), 500


# POST: Add a transaction
@transactions_bp.route("", methods=["POST"])
def add_transaction():

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid request data."
        }), 400

    validated_data, error = validate_transaction_data(data)

    if error:
        return jsonify({
            "message": error
        }), 400

    try:

        transaction = Transaction(
            user_id=user_id,
            **validated_data
        )

        db.session.add(transaction)
        db.session.commit()

        return jsonify({
            "message": "Transaction added successfully!",
            "transaction": transaction_to_dict(transaction)
        }), 201

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to add transaction."
        }), 500


# GET: Financial summary
@transactions_bp.route("/summary", methods=["GET"])
def transaction_summary():

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        transactions = Transaction.query.filter_by(
            user_id=user_id
        ).all()

        income = sum(
            (
                Decimal(str(item.amount))
                for item in transactions
                if item.transaction_type == "income"
            ),
            Decimal("0.00")
        )

        expenses = sum(
            (
                Decimal(str(item.amount))
                for item in transactions
                if item.transaction_type == "expense"
            ),
            Decimal("0.00")
        )

        balance = income - expenses

        return jsonify({
            "total_transactions": len(transactions),
            "total_income": float(income),
            "total_expenses": float(expenses),
            "net_balance": float(balance)
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to calculate financial summary."
        }), 500


# PUT: Update a transaction
@transactions_bp.route("/<int:transaction_id>", methods=["PUT"])
def update_transaction(transaction_id):

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        transaction = Transaction.query.filter_by(
            id=transaction_id,
            user_id=user_id
        ).first()

        if not transaction:
            return jsonify({
                "message": "Transaction not found."
            }), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "message": "Invalid request data."
            }), 400

        validated_data, error = validate_transaction_data(data)

        if error:
            return jsonify({
                "message": error
            }), 400

        for field, value in validated_data.items():
            setattr(transaction, field, value)

        db.session.commit()

        return jsonify({
            "message": "Transaction updated successfully!",
            "transaction": transaction_to_dict(transaction)
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to update transaction."
        }), 500


# DELETE: Delete a transaction
@transactions_bp.route("/<int:transaction_id>", methods=["DELETE"])
def delete_transaction(transaction_id):

    user_id = get_current_user_id()

    if not user_id:
        return jsonify({
            "message": "Please log in first."
        }), 401

    try:

        transaction = Transaction.query.filter_by(
            id=transaction_id,
            user_id=user_id
        ).first()

        if not transaction:
            return jsonify({
                "message": "Transaction not found."
            }), 404

        db.session.delete(transaction)
        db.session.commit()

        return jsonify({
            "message": "Transaction deleted successfully!"
        }), 200

    except SQLAlchemyError:

        db.session.rollback()

        return jsonify({
            "message": "Unable to delete transaction."
        }), 500
