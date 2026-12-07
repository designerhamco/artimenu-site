export const DESIGN_MENU_FOCUS_POLICY = Object.freeze({
  representativeQr: true,
  smartCall: true,
  storeOperations: true,
  staffManagement: true,
  tableManagement: true,
  pickupQueue: true,
});

export function isStoreOperationsAvailable() {
  return DESIGN_MENU_FOCUS_POLICY.storeOperations;
}

export function isStaffManagementAvailable() {
  return DESIGN_MENU_FOCUS_POLICY.staffManagement;
}
