export function errorMessage(error, fallback = 'Không thể thực hiện thao tác. Vui lòng thử lại.') {
  const body = error?.response?.data;
  const candidates = [
    body?.message,
    body?.error?.message,
    body?.error,
    ...Object.values(body?.errors || {}).flat(),
    error?.message,
  ];
  return (
    candidates
      .find(
        (value) =>
          typeof value === 'string' &&
          value.trim() &&
          value.length < 600 &&
          !/SQLSTATE|\bSQL\b|PDOException|stack\s*trace|\bat\s+\S+\s*\(|\.(php|js):\d|SELECT\s+.+\s+FROM|INSERT\s+INTO|<html|Request failed with status code/i.test(
            value,
          ),
      )
      ?.trim() || fallback
  );
}
