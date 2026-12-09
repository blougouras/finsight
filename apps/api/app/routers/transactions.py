from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user_id
from app.models import Category, Transaction
from app.schemas import Kind, TransactionIn, TransactionOut

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _month_range(month: str) -> tuple[date, date]:
    """'2026-12' -> (2026-12-01, 2027-01-01): start inclusive, end exclusive."""
    year, mon = map(int, month.split("-"))
    start = date(year, mon, 1)
    end = date(year + 1, 1, 1) if mon == 12 else date(year, mon + 1, 1)
    return start, end


def _validate_category(db: Session, category_id: int, user_id: int, kind: str) -> None:
    category = db.scalar(
        select(Category).where(Category.id == category_id, Category.user_id == user_id)
    )
    if category is None:
        raise HTTPException(status_code=422, detail="Category not found")
    if category.kind != kind:
        raise HTTPException(
            status_code=422, detail="Category kind does not match transaction kind"
        )


def _get_owned_transaction(db: Session, transaction_id: int, user_id: int) -> Transaction:
    transaction = db.scalar(
        select(Transaction).where(
            Transaction.id == transaction_id, Transaction.user_id == user_id
        )
    )
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    data: TransactionIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    _validate_category(db, data.category_id, user_id, data.kind)
    transaction = Transaction(user_id=user_id, **data.model_dump())
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("", response_model=list[TransactionOut])
def list_transactions(
    month: str | None = Query(None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="YYYY-MM"),
    kind: Kind | None = None,
    category_id: int | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    stmt = select(Transaction).where(Transaction.user_id == user_id)
    if month:
        start, end = _month_range(month)
        stmt = stmt.where(Transaction.occurred_on >= start, Transaction.occurred_on < end)
    if kind:
        stmt = stmt.where(Transaction.kind == kind)
    if category_id:
        stmt = stmt.where(Transaction.category_id == category_id)
    stmt = (
        stmt.order_by(Transaction.occurred_on.desc(), Transaction.id.desc())
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(stmt).all()


@router.get("/{transaction_id}", response_model=TransactionOut)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return _get_owned_transaction(db, transaction_id, user_id)


@router.put("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    transaction_id: int,
    data: TransactionIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    transaction = _get_owned_transaction(db, transaction_id, user_id)
    _validate_category(db, data.category_id, user_id, data.kind)
    for field, value in data.model_dump().items():
        setattr(transaction, field, value)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    transaction = _get_owned_transaction(db, transaction_id, user_id)
    db.delete(transaction)
    db.commit()