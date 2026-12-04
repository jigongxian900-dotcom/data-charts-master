/* Select a dashboard layout from the reader task and verified metric roles. */
(function (root, factory) {
  const select = factory();
  if (typeof module === "object" && module.exports) module.exports = select;
  else root.selectKpiLayout = select;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  return function selectKpiLayout({ task, levels = [] }) {
    if (task === "decision") {
      const exceeded = levels.find(item => item.role === "operating-limit" &&
        Number.isFinite(item.current) && Number.isFinite(item.limit) &&
        (item.direction === "upper" ? item.current > item.limit :
          item.direction === "lower" && item.current < item.limit));
      if (exceeded) return "priority";
    }
    return task === "diagnosis" ? "drill" : "overview";
  };
});
