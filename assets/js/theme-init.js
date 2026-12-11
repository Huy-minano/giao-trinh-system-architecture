/* Chạy đồng bộ trong <head> để tránh nháy màu khi tải trang.
   Khóa lưu trữ phải trùng với meta.storageKey trong curriculum.js. */
(function () {
  var theme = null;
  try { theme = (JSON.parse(localStorage.getItem("sa-course:v1") || "{}")).theme; } catch (e) { /* bỏ qua */ }
  if (theme !== "dark" && theme !== "light") {
    theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
})();
