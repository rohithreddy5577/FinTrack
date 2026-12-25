from database.db import db


class Transaction(db.Model):

    __tablename__ = "transactions"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    transaction_type = db.Column(
        db.String(10),
        nullable=False
    )

    title = db.Column(db.String(150), nullable=False)

    amount = db.Column(db.Numeric(12, 2), nullable=False)

    category = db.Column(db.String(50), nullable=False)

    transaction_date = db.Column(db.Date, nullable=False)

    payment_method = db.Column(db.String(50))

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.current_timestamp(),
        nullable=False
    )

    user = db.relationship(
        "User",
        back_populates="transactions"
    )

    __table_args__ = (
        db.CheckConstraint(
            "transaction_type IN ('income', 'expense')",
            name="check_transaction_type"
        ),
        db.CheckConstraint(
            "amount > 0",
            name="check_transaction_amount"
        ),
    )
