from typing import Dict, List


def simplify_debts(
    net_balances: Dict[int, float],
    user_lookup: Dict[int, dict],
) -> List[dict]:
    """
    net_balances: {user_id: net_amount}
      positive  -> user should receive money (creditor)
      negative  -> user owes money (debtor)
    Returns minimum transactions list:
      [{"from_user_id": ..., "to_user_id": ..., "amount": ...}, ...]
    """
    debtors: List[List[object]] = []
    creditors: List[List[object]] = []

    for user_id, balance in net_balances.items():
        rounded = round(float(balance), 2)
        if rounded < -0.01:
            debtors.append([user_id, abs(rounded)])
        elif rounded > 0.01:
            creditors.append([user_id, rounded])

    # Largest amounts first for clean greedy settlement
    debtors.sort(key=lambda x: x[1], reverse=True)
    creditors.sort(key=lambda x: x[1], reverse=True)

    settlements: List[dict] = []
    i = 0
    j = 0

    while i < len(debtors) and j < len(creditors):
        debtor_id, debt_amt = debtors[i]
        creditor_id, credit_amt = creditors[j]

        settle_amt = round(min(float(debt_amt), float(credit_amt)), 2)
        if settle_amt > 0.01 and debtor_id != creditor_id:
            debtor_info = user_lookup.get(debtor_id, {})
            creditor_info = user_lookup.get(creditor_id, {})
            settlements.append(
                {
                    "from_user_id": debtor_id,
                    "from_user_name": debtor_info.get("full_name", f"User #{debtor_id}"),
                    "from_user_avatar": debtor_info.get("avatar_url"),
                    "to_user_id": creditor_id,
                    "to_user_name": creditor_info.get("full_name", f"User #{creditor_id}"),
                    "to_user_avatar": creditor_info.get("avatar_url"),
                    "amount": settle_amt,
                }
            )

        remaining_debt = round(float(debt_amt) - settle_amt, 2)
        remaining_credit = round(float(credit_amt) - settle_amt, 2)

        if remaining_debt <= 0.01:
            i += 1
        else:
            debtors[i][1] = remaining_debt

        if remaining_credit <= 0.01:
            j += 1
        else:
            creditors[j][1] = remaining_credit

    return settlements