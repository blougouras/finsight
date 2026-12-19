from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator, EmailStr

# Category
Kind = Literal["income", "expense"]

# Transaction
Currency = Literal["BRL", "USD"]
ExpenseType = Literal["fixed", "variable"]

class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    kind: Kind

class CategoryUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)

class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    kind: Kind

class TransactionIn(BaseModel):
    category_id: int
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    currency: Currency
    kind: Kind
    expense_type: ExpenseType | None = None
    description: str | None = Field(default=None, max_length=255)
    occurred_on: date

    @model_validator(mode="after")
    def check_expense_type(self):
        if self.kind == "expense" and self.expense_type is None:
            raise ValueError("expense_type is required for expenses")
        if self.kind == "income" and self.expense_type is not None:
            raise ValueError("expense_type must be empty for income")
        return self

class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int
    amount: Decimal
    currency: Currency
    kind: Kind
    expense_type: ExpenseType | None
    description: str | None
    occurred_on: date
    created_at: datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr


class Token(BaseModel):
    access_token: str
    token_type: str