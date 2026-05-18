import {
  getAdminStats,
  getPlatformSettings,
  listAdminStores,
  listAdminUsers,
  toggleStoreActive,
  toggleUserBan,
  updatePlatformSettings,
  updateUserPlan,
  updateOwnerPlanByStoreId,
  getUserDetail as repoGetUserDetail,
  bulkToggleStores as repoBulkToggleStores,
  bulkUpdateStorePlans as repoBulkUpdateStorePlans,
} from "../repositories/admin.repository";
import { logAction, getRecentLogs } from "./audit.service";

export async function getPlatformStats() {
  return getAdminStats();
}

export async function getStores(params: {
  page?: number;
  search?: string;
  status?: "active" | "inactive";
}) {
  return listAdminStores({
    page: params.page,
    pageSize: 20,
    search: params.search,
    status: params.status,
  });
}

export async function toggleStore(storeId: string, adminId: string) {
  const updated = await toggleStoreActive(storeId);
  if (!updated) throw new Error("StoreNotFound");
  await logAction(adminId, "STORE_TOGGLE", "store", storeId, {
    isActive: updated.isActive,
  });
  return updated;
}

export async function updateStoreOwnerPlan(storeId: string, plan: string, adminId: string) {
  const updated = await updateOwnerPlanByStoreId(storeId, plan);
  if (!updated) throw new Error("StoreNotFound");
  await logAction(adminId, "STORE_PLAN_CHANGE", "store", storeId, {
    plan,
    ownerEmail: updated.email,
  });
  return updated;
}

export async function getUsers(params: { page?: number; search?: string }) {
  return listAdminUsers({
    page: params.page,
    pageSize: 20,
    search: params.search,
  });
}

export async function toggleUser(userId: string, adminId: string) {
  const updated = await toggleUserBan(userId);
  if (!updated) throw new Error("UserNotFound");
  await logAction(adminId, "USER_BAN", "user", userId, {
    isActive: updated.isActive,
  });
  return updated;
}

export async function updateUserPlanByAdmin(userId: string, plan: string, adminId: string) {
  const updated = await updateUserPlan(userId, plan);
  if (!updated) throw new Error("UserNotFound");
  await logAction(adminId, "USER_PLAN_CHANGE", "user", userId, { plan });
  return updated;
}

export async function getAdminPlatformSettings() {
  return getPlatformSettings();
}

export async function updateAdminPlatformSettings(
  input: { maintenanceMode?: boolean; settings?: Record<string, unknown> },
  adminId: string,
) {
  const result = await updatePlatformSettings(input);
  await logAction(adminId, "SETTINGS_UPDATE", "platform_settings", null, {
    maintenanceMode: input.maintenanceMode,
  });
  return result;
}

export async function getUserDetail(userId: string) {
  return repoGetUserDetail(userId);
}

export async function bulkToggleStores(storeIds: string[], adminId: string) {
  const result = await repoBulkToggleStores(storeIds);
  await logAction(adminId, "STORE_TOGGLE", "store", null, {
    storeIds,
    count: storeIds.length,
  });
  return result;
}

export async function bulkUpdateStorePlans(storeIds: string[], plan: string, adminId: string) {
  const result = await repoBulkUpdateStorePlans(storeIds, plan);
  await logAction(adminId, "STORE_PLAN_CHANGE", "store", null, {
    storeIds,
    plan,
    count: storeIds.length,
  });
  return result;
}

export async function getRecentAuditLogs(limit = 10) {
  return getRecentLogs(limit);
}
