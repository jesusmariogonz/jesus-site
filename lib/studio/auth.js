/* Misma clave que /admin/moderacion y /admin/llm (ADMIN_MODERATION_SECRET). */
export function autorizado(request) {
  const secret = request.headers.get("x-admin-secret");
  const expected = process.env.ADMIN_MODERATION_SECRET;
  return Boolean(expected) && secret === expected;
}
