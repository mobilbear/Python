const runs = [
  {
    runId: "run-1001",
    projectId: "PRJ-1001",
    projectName: "Green Infra Modernization",
    stage: "Due Diligence",
    noteGeneratedAt: "2024-07-18",
    runSeq: 1,
    runVersionLabel: "V1",
    generatedBy: "melissa.chen@aiib.org",
    status: "Generated",
    inputDoc: { fileId: "file-in-1001", name: "Project_PRJ-1001_V1_InputDoc_20240718.pdf" },
    outputReport: { fileId: "file-out-1001", name: "Project_PRJ-1001_V1_PDReviewReport_20240718.pdf" },
    feedbackCount: 2,
  },
  {
    runId: "run-1002",
    projectId: "PRJ-1001",
    projectName: "Green Infra Modernization",
    stage: "Monitoring",
    noteGeneratedAt: "2024-10-04",
    runSeq: 2,
    runVersionLabel: "V2",
    generatedBy: "melissa.chen@aiib.org",
    status: "Generated",
    inputDoc: { fileId: "file-in-1002", name: "Project_PRJ-1001_V2_InputDoc_20241004.docx" },
    outputReport: { fileId: "file-out-1002", name: "Project_PRJ-1001_V2_PDReviewReport_20241004.pdf" },
    feedbackCount: 1,
  },
  {
    runId: "run-2001",
    projectId: "PRJ-1044",
    projectName: "Digital Inclusion Program",
    stage: "Assessment",
    noteGeneratedAt: "2024-11-22",
    runSeq: 1,
    runVersionLabel: "V1",
    generatedBy: "liang.hao@aiib.org",
    status: "Failed",
    inputDoc: { fileId: "file-in-2001", name: "Project_PRJ-1044_V1_InputDoc_20241122.pdf" },
    outputReport: null,
    feedbackCount: 0,
  },
  {
    runId: "run-3001",
    projectId: "PRJ-2099",
    projectName: "Seismic Resilience Upgrade",
    stage: "Approval",
    noteGeneratedAt: "2025-01-15",
    runSeq: 1,
    runVersionLabel: "V1",
    generatedBy: "amir.khan@aiib.org",
    status: "Draft",
    inputDoc: { fileId: "file-in-3001", name: "Project_PRJ-2099_V1_InputDoc_20250115.docx" },
    outputReport: null,
    feedbackCount: 0,
  },
  {
    runId: "run-4001",
    projectId: "PRJ-4000",
    projectName: "Climate Risk Analytics",
    stage: "Monitoring",
    noteGeneratedAt: "2024-09-30",
    runSeq: 3,
    runVersionLabel: "V3",
    generatedBy: "wei.zhang@aiib.org",
    status: "Archived",
    inputDoc: { fileId: "file-in-4001", name: "Project_PRJ-4000_V3_InputDoc_20240930.pdf" },
    outputReport: { fileId: "file-out-4001", name: "Project_PRJ-4000_V3_PDReviewReport_20240930.pdf" },
    feedbackCount: 3,
  },
];

const currentUser = {
  name: "Natalie Reviewer",
  email: "natalie.reviewer@aiib.org",
  role: "Multiagent_Reviewer", // Multiagent_Admin | Multiagent_Reviewer | Multiagent_ViewOnly
};

const feedbackStore = {};

const tableBody = document.querySelector("#inventoryTable tbody");
const emptyState = document.querySelector("#emptyState");
const pageInfo = document.querySelector("#pageInfo");
const pageInput = document.querySelector("#pageInput");
const pageTotalLabel = document.querySelector("#pageTotal");
const prevPageBtn = document.querySelector("#prevPage");
const nextPageBtn = document.querySelector("#nextPage");
const toast = document.querySelector("#toast");
const feedbackModal = document.querySelector("#feedbackModal");
const fbFields = {
  projectId: document.getElementById("fbProjectId"),
  projectName: document.getElementById("fbProjectName"),
  runVersion: document.getElementById("fbRunVersion"),
  userName: document.getElementById("fbUserName"),
  userEmail: document.getElementById("fbUserEmail"),
  team: document.getElementById("fbTeam"),
  type: document.getElementById("fbType"),
  comment: document.getElementById("fbComment"),
};
let currentRunId = null;
let sortState = { field: "noteGeneratedAt", direction: "desc" };
let filtered = [...runs];
let pageSize = 50;
let currentPage = 1;

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-CA");
}

function statusClass(status) {
  switch (status) {
    case "Generated":
      return "status-generated";
    case "Failed":
      return "status-failed";
    case "Archived":
      return "status-archived";
    default:
      return "status-draft";
  }
}

function applyFilters() {
  const projectId = document.getElementById("projectIdInput").value.toLowerCase();
  const projectName = document.getElementById("projectNameInput").value.toLowerCase();
  const stage = document.getElementById("stageSelect").value;
  const status = document.getElementById("statusSelect").value;
  const dateFrom = document.getElementById("dateFrom").value;
  const dateTo = document.getElementById("dateTo").value;

  filtered = runs.filter((run) => {
    const matchesId = !projectId || run.projectId.toLowerCase().includes(projectId);
    const matchesName = !projectName || run.projectName.toLowerCase().includes(projectName);
    const matchesStage = !stage || run.stage === stage;
    const matchesStatus = !status || run.status === status;
    const matchesDateFrom = !dateFrom || new Date(run.noteGeneratedAt) >= new Date(dateFrom);
    const matchesDateTo = !dateTo || new Date(run.noteGeneratedAt) <= new Date(dateTo);
    return matchesId && matchesName && matchesStage && matchesStatus && matchesDateFrom && matchesDateTo;
  });

  sortData();
  currentPage = 1;
  renderTable();
}

function resetFilters() {
  document.getElementById("projectIdInput").value = "";
  document.getElementById("projectNameInput").value = "";
  document.getElementById("stageSelect").value = "";
  document.getElementById("statusSelect").value = "";
  document.getElementById("dateFrom").value = "";
  document.getElementById("dateTo").value = "";
  applyFilters();
}

function sortData() {
  filtered.sort((a, b) => {
    const { field, direction } = sortState;
    const dir = direction === "asc" ? 1 : -1;
    if (field === "noteGeneratedAt") {
      return (new Date(a.noteGeneratedAt) - new Date(b.noteGeneratedAt)) * dir;
    }
    if (field === "projectId" || field === "projectName" || field === "stage") {
      return a[field].localeCompare(b[field]) * dir;
    }
    return 0;
  });
}

function renderTable() {
  tableBody.innerHTML = "";
  if (!filtered.length) {
    emptyState.style.display = "block";
    pageInfo.textContent = "Showing 0 of 0";
    pageTotalLabel.textContent = "/ 1";
    return;
  }
  emptyState.style.display = "none";

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * pageSize;
  const end = start + pageSize;
  const pageData = filtered.slice(start, end);

  pageInfo.textContent = `Showing ${start + 1}-${start + pageData.length} of ${filtered.length}`;
  pageTotalLabel.textContent = `/ ${totalPages}`;
  pageInput.value = currentPage;

  pageData.forEach((run) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${run.projectId}</td>
      <td><a class="link" data-detail="${run.runId}">${run.projectName}</a></td>
      <td>${run.stage}</td>
      <td>${formatDate(run.noteGeneratedAt)}</td>
      <td><span class="badge-pill">${run.runVersionLabel}</span></td>
      <td>${run.generatedBy || "-"}</td>
      <td><button class="btn btn-secondary" data-download="input" data-id="${run.runId}">Download</button></td>
      <td>${run.outputReport ? `<button class="btn btn-secondary" data-download="report" data-id="${run.runId}">Download</button>` : '<span class="note">Pending</span>'}</td>
      <td>${renderFeedbackCell(run)}</td>
      <td><button class="btn btn-ghost" data-view="${run.runId}">View Detail</button></td>
    `;
    tableBody.appendChild(tr);

    tr.querySelectorAll("[data-download]").forEach((btn) =>
      btn.addEventListener("click", () => handleDownload(btn.dataset.download, run))
    );

    const link = tr.querySelector("[data-detail]");
    link.addEventListener("click", () => handleDetail(run));

    const fbBtn = tr.querySelector("[data-feedback]");
    fbBtn?.addEventListener("click", () => openFeedback(run));

    const viewBtn = tr.querySelector("[data-view]");
    viewBtn.addEventListener("click", () => handleDetail(run));
  });

  prevPageBtn.disabled = currentPage === 1;
  nextPageBtn.disabled = currentPage === totalPages;
}

function renderFeedbackCell(run) {
  const count = feedbackStore[run.runId]?.length || run.feedbackCount || 0;
  const disabled = currentUser.role === "Multiagent_ViewOnly";
  const viewLabel = count ? `View (${count})` : "View (0)";
  const addBtn = `<button class="btn btn-primary" data-feedback="${run.runId}" ${disabled ? "disabled" : ""}>Add</button>`;
  const viewLink = `<a class="feedback-link" onclick="handleViewFeedback('${run.runId}')">${viewLabel}</a>`;
  return `${addBtn}<br><small>${viewLink}</small>`;
}

function handleDownload(kind, run) {
  if (kind === "input" && run.inputDoc) {
    alert(`Download input doc: ${run.inputDoc.name}`);
  }
  if (kind === "report" && run.outputReport) {
    alert(`Download PD Review report: ${run.outputReport.name}`);
  }
}

function handleDetail(run) {
  alert(`Open run detail for ${run.projectName} (${run.runVersionLabel})`);
}

function openFeedback(run) {
  if (currentUser.role === "Multiagent_ViewOnly") {
    alert("You do not have permission to submit feedback.");
    return;
  }
  currentRunId = run.runId;
  fbFields.projectId.value = run.projectId;
  fbFields.projectName.value = run.projectName;
  fbFields.runVersion.value = run.runVersionLabel;
  fbFields.userName.value = currentUser.name;
  fbFields.userEmail.value = currentUser.email;
  fbFields.team.value = "";
  fbFields.type.value = "";
  fbFields.comment.value = "";
  feedbackModal.style.display = "flex";
}

function closeModal() {
  feedbackModal.style.display = "none";
}

function showToast(message) {
  toast.textContent = message;
  toast.style.display = "block";
  setTimeout(() => (toast.style.display = "none"), 2000);
}

function submitFeedback() {
  const comment = fbFields.comment.value.trim();
  if (!fbFields.team.value) {
    alert("Team is required");
    return;
  }
  if (comment.length < 10 || comment.length > 2000) {
    alert("Comment must be between 10 and 2000 characters.");
    return;
  }
  const feedback = {
    feedbackId: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
    runId: currentRunId,
    projectId: fbFields.projectId.value,
    userName: currentUser.name,
    userEmail: currentUser.email,
    teamCode: fbFields.team.value,
    commentText: comment,
    feedbackType: fbFields.type.value || null,
    createdAt: new Date().toISOString(),
  };
  feedbackStore[currentRunId] = feedbackStore[currentRunId] || [];
  feedbackStore[currentRunId].push(feedback);
  showToast("Feedback submitted");
  closeModal();
  renderTable();
}

function handleViewFeedback(runId) {
  const items = feedbackStore[runId] || [];
  if (!items.length) {
    alert("No feedback yet for this run.");
    return;
  }
  const summary = items
    .map((f) => `• ${f.teamCode} (${f.userName}) @ ${new Date(f.createdAt).toLocaleString()}:\n  ${f.commentText}`)
    .join("\n\n");
  alert(summary);
}

function initSortHandlers() {
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.style.cursor = "pointer";
    th.addEventListener("click", () => {
      const field = th.dataset.sort;
      if (sortState.field === field) {
        sortState.direction = sortState.direction === "asc" ? "desc" : "asc";
      } else {
        sortState.field = field;
        sortState.direction = "asc";
      }
      sortData();
      renderTable();
    });
  });
}

function initPagination() {
  prevPageBtn.addEventListener("click", () => {
    currentPage = Math.max(1, currentPage - 1);
    renderTable();
  });
  nextPageBtn.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(totalPages, currentPage + 1);
    renderTable();
  });
  pageInput.addEventListener("change", () => {
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const target = Math.max(1, Math.min(totalPages, Number(pageInput.value)));
    currentPage = target;
    renderTable();
  });
}

function initFilters() {
  document.getElementById("searchBtn").addEventListener("click", applyFilters);
  document.getElementById("resetBtn").addEventListener("click", resetFilters);
}

function initModal() {
  document.getElementById("closeModal").addEventListener("click", closeModal);
  document.getElementById("cancelModal").addEventListener("click", closeModal);
  document.getElementById("submitFeedback").addEventListener("click", submitFeedback);
  feedbackModal.addEventListener("click", (e) => {
    if (e.target === feedbackModal) closeModal();
  });
}

function initDownload() {
  document.getElementById("downloadBtn").addEventListener("click", () => {
    alert("Export current filtered list to CSV/Excel (wire to backend)");
  });
}

function init() {
  initFilters();
  initSortHandlers();
  initPagination();
  initModal();
  initDownload();
  applyFilters();
}

window.handleViewFeedback = handleViewFeedback;

document.addEventListener("DOMContentLoaded", init);
