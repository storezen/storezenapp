export type AuthUser = {
  id: string;
  email: string;
  storeId: string | null;
  role: "owner" | "admin" | "manager" | "viewer" | null;
  plan: string | null;
  isAdmin: boolean;
};
