from database.db import db


class Goal(db.Model):

    __tablename__ = "goals"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    name = db.Column(db.String(150), nullable=False)

    target_amount = db.Column(db.Numeric(12, 2), nullable=False)

    saved_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False,
        default=0
    )

    target_date = db.Column(db.Date)

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.current_timestamp(),
        nullable=False
    )

    user = db.relationship(
        "User",
        back_populates="goals"
    )

    __table_args__ = (
        db.CheckConstraint(
            "target_amount > 0",
            name="check_goal_target"
        ),
        db.CheckConstraint(
            "saved_amount >= 0",
            name="check_goal_saved"
        ),
    )
