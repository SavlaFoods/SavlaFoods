// One-shot hand-off: SelectCustomerScreen sets a lot no, HomeScreen consumes it on focus.
let pendingLot: string | null = null;

export const setPendingLotSearch = (lot: string) => {
  pendingLot = lot;
};

export const consumePendingLotSearch = (): string | null => {
  const lot = pendingLot;
  pendingLot = null;
  return lot;
};
