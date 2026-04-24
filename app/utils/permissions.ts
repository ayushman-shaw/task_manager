export const hasPermission = (
  user: any,
  resource: string,
  action: string
) => {
  return user?.role?.permissions?.[resource]?.[action] ?? false;
};