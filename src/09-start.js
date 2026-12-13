/* ===== 啟動 ===== */
applyGuide();
if(/[?&]role=teacher\b/.test(location.search))G.teacher();else G.intro();
