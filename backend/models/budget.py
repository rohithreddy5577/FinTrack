from database.db import db


class Budget(db.Model):

    __tablename__ = "budgets"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    category = db.Column(
        db.String(50),
        nullable=False
    )

    amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    month = db.Column(
        db.Date,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.current_timestamp(),
        nullable=False
    )

    user = db.relationship(
        "User",
        back_populates="budgets"
    )

    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "category",
            "month",
            name="unique_user_budget_month"
        ),

        db.CheckConstraint(
            "amount > 0",
            name="check_budget_amount"
        ),
    )