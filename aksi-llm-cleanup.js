/* Remove legacy browser-persisted provider credentials. Never read or migrate them. */
(function () {
  "use strict";
  var keys = ["aksi:llm:secrets:v1", "aksi_llm_secrets_v1", "aksi_gh_pat_v1", "aksi:server:token", "AKSI_SESSION_V1", "aksi:llm:session:v1"];
  keys.forEach(function (key) {
    try { localStorage.removeItem(key); } catch (e) {}
    try { sessionStorage.removeItem(key); } catch (e) {}
  });
})();
