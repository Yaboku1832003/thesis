import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  getUsers,
  suspendUser,
  unsuspendUser,
  deleteUser,
  updateUserRole,
  type User,
} from "@/lib/api/users";
import {
  Users,
  Activity,
  ChevronLeft,
  ChevronRight,
  Ban,
  Trash2,
  Search,
  UserCheck,
  RefreshCw,
  X,
  AlertTriangle,
  CalendarDays,
  Shield,
  Unlock,
  Flame,
  Award,
  Target, // <-- NEW ICONS FOR DETAILS MODAL
} from "lucide-react";

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title: "Manage Users — Vlogish Admin" }] }),
  component: ManageUsersPage,
});

function ManageUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- MODAL STATES ---
  const [suspendModal, setSuspendModal] = useState<{
    isOpen: boolean;
    user: User | null;
    days: number;
  }>({ isOpen: false, user: null, days: 7 });
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    user: User | null;
    confirmText: string;
  }>({ isOpen: false, user: null, confirmText: "" });
  const [roleModal, setRoleModal] = useState<{
    isOpen: boolean;
    user: User | null;
    newRole: "admin" | "user";
  }>({ isOpen: false, user: null, newRole: "user" });
  const [unsuspendModal, setUnsuspendModal] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  });
  const [errorModal, setErrorModal] = useState<{ isOpen: boolean; message: string }>({
    isOpen: false,
    message: "",
  });

  // NEW: Details Modal State
  const [detailsModal, setDetailsModal] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  });

  const loadUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load users.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- CALENDAR STATE & LOGIC ---
  const [currentCalDate, setCurrentCalDate] = useState(new Date());
  // Real "today" for highlighting the actual current day
  const realToday = new Date();
  const currentMonth = currentCalDate.getMonth();
  const currentYear = currentCalDate.getFullYear();
  const monthName = currentCalDate.toLocaleString("default", { month: "long" });
  // Get total days in the currently viewed month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  // Find what day of the week the month starts on (0 = Sun, 1 = Mon...)
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  // Adjust offset so Monday is the first column (0 = Mon, 6 = Sun)
  const startDayOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const handlePrevMonth = () => {
    setCurrentCalDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentCalDate(new Date(currentYear, currentMonth + 1, 1));
  };
  useEffect(() => {
    loadUsers();
  }, []);

  // --- HELPER FUNCTIONS ---
  const getDaysLeft = (dateString: string | null) => {
    if (!dateString) return 0;
    const targetDate = new Date(dateString).getTime();
    const now = new Date().getTime();
    const diff = targetDate - now;
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  // Calculates total days from joined date to today (Life Score)
  const getLifeScore = (joinedDateString: string) => {
    const joinedDate = new Date(joinedDateString).getTime();
    const now = new Date().getTime();
    const diff = now - joinedDate;
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  // --- ACTION HANDLERS ---
  const confirmSuspend = async () => {
    if (!suspendModal.user || suspendModal.days < 1) return;
    const targetUserId = suspendModal.user.id;
    const targetDays = suspendModal.days;

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + targetDays);

    setUsers(
      users.map((u) =>
        u.id === targetUserId
          ? { ...u, status: "suspended", suspended_until: futureDate.toISOString() }
          : u,
      ),
    );
    setSuspendModal({ isOpen: false, user: null, days: 7 });

    try {
      await suspendUser(targetUserId, targetDays);
    } catch (err: any) {
      loadUsers();
      setErrorModal({ isOpen: true, message: err.message || "Failed to suspend user." });
    }
  };

  const confirmUnsuspend = async () => {
    if (!unsuspendModal.user) return;
    const targetUserId = unsuspendModal.user.id;

    setUsers(
      users.map((u) =>
        u.id === targetUserId ? { ...u, status: "active", suspended_until: null } : u,
      ),
    );
    setUnsuspendModal({ isOpen: false, user: null });

    try {
      await unsuspendUser(targetUserId);
    } catch (err: any) {
      loadUsers();
      setErrorModal({ isOpen: true, message: err.message || "Failed to lift suspension." });
    }
  };

  const confirmDelete = async () => {
    if (!deleteModal.user) return;
    const targetUserId = deleteModal.user.id;

    setUsers(users.filter((u) => u.id !== targetUserId));
    setDeleteModal({ isOpen: false, user: null, confirmText: "" });

    try {
      await deleteUser(targetUserId);
    } catch (err: any) {
      loadUsers();
      setErrorModal({ isOpen: true, message: err.message || "Failed to delete user." });
    }
  };

  const confirmRoleUpdate = async () => {
    if (!roleModal.user) return;
    const targetUserId = roleModal.user.id;
    const targetRole = roleModal.newRole;

    setUsers(users.map((u) => (u.id === targetUserId ? { ...u, role: targetRole } : u)));
    setRoleModal({ isOpen: false, user: null, newRole: "user" });

    try {
      await updateUserRole(targetUserId, targetRole);
    } catch (err: any) {
      loadUsers();
      setErrorModal({ isOpen: true, message: err.message || "Failed to update role." });
    }
  };

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "active").length;

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-700 pb-20 relative">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Manage Users</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage your community.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            placeholder="Search users..."
            className="w-full pl-11 pr-4 py-2 bg-card border border-border/50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* COMPACT DASHBOARD GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 auto-rows-auto">
        {/* SMALLER TOTAL USERS */}
        <div className="md:col-span-1 bg-card border-2 border-border/40 rounded-[1.25rem] p-5 shadow-sm flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                <Users size={20} />
              </div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Total Users
              </p>
            </div>
            <h2 className="text-3xl font-extrabold text-foreground tracking-tight">
              {isLoading ? "-" : totalUsers}
            </h2>
          </div>
        </div>

        {/* SMALLER ACTIVE USERS */}
        <div className="md:col-span-1 bg-card border-2 border-border/40 rounded-[1.25rem] p-5 shadow-sm flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center">
                <Activity size={20} />
              </div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Active
              </p>
            </div>
            <h2 className="text-3xl font-extrabold text-foreground tracking-tight">
              {isLoading ? "-" : activeUsers}
            </h2>
          </div>
        </div>

        {/* COMPACT CALENDAR */}
        <div className="md:col-span-2 bg-card border-2 border-border/40 rounded-[1.25rem] p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-foreground leading-none">
                {monthName} {currentYear}
              </h3>
              <p className="text-xs text-muted-foreground font-medium mt-1">Schedule & Activity</p>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 bg-muted/30 hover:bg-muted text-muted-foreground rounded-full transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 bg-muted/30 hover:bg-muted text-muted-foreground rounded-full transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-y-2 gap-x-1 text-center flex-1">
            {/* Days of the week header */}
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
              <div key={day} className="text-[10px] font-bold text-muted-foreground uppercase">
                {day}
              </div>
            ))}

            {/* Empty slots for days before the 1st of the month */}
            {Array.from({ length: startDayOffset }).map((_, index) => (
              <div key={`empty-${index}`} />
            ))}

            {/* Actual days of the month */}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((date) => {
              // Check if this specific date cell is exactly "today"
              const isToday =
                date === realToday.getDate() &&
                currentMonth === realToday.getMonth() &&
                currentYear === realToday.getFullYear();

              // You can update this array later with real data from your API
              const hasActivity = [5, 12, 18, 24].includes(date);

              return (
                <div key={date} className="flex flex-col items-center justify-center relative">
                  <button
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      isToday
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30 scale-110"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    {date}
                  </button>
                  {hasActivity && !isToday && (
                    <span className="absolute bottom-0 w-1 h-1 bg-orange-400 rounded-full" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* USER LIST WITH DETAILS BUTTON TRIGGER */}
        <div className="md:col-span-4 mt-4 space-y-3">
          <div className="flex items-center justify-between px-2 mb-1">
            <h3 className="text-lg font-bold text-foreground">Recent Members</h3>
            <button
              onClick={loadUsers}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin text-primary" : ""} />
            </button>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground bg-card border border-border/50 rounded-[1.25rem] shadow-sm">
              <RefreshCw className="animate-spin mb-3" size={28} />
              <p className="text-sm font-medium">Loading user data...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-destructive/10 text-destructive rounded-[1.25rem] font-medium text-center border border-destructive/20 text-sm">
              {error}
            </div>
          ) : users.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground bg-card border border-border/50 rounded-[1.25rem] shadow-sm font-medium text-sm">
              No users found.
            </div>
          ) : (
            users.map((user) => {
              const daysLeft = user.status === "suspended" ? getDaysLeft(user.suspended_until) : 0;
              return (
                <div
                  key={user.id}
                  className="bg-card border border-border/50 rounded-[1.25rem] p-3 sm:p-4 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                >
                  {/* User Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0 w-full sm:w-auto">
                    <div className="w-10 h-10 shrink-0">
                      <img
                        src={
                          user.profile_photo_path
                            ? `http://localhost:8000/storage/${user.profile_photo_path}`
                            : `https://ui-avatars.com/api/?name=${user.name}&background=random`
                        }
                        alt={user.name}
                        className="w-full h-full object-cover rounded-full border border-background shadow-sm"
                      />
                    </div>
                    <div className="min-w-0 flex-1 pr-2">
                      <h4
                        className="font-bold text-foreground text-sm leading-tight truncate"
                        title={user.name}
                      >
                        {user.name}
                      </h4>
                      <p className="text-xs text-muted-foreground truncate" title={user.email}>
                        {user.email}
                      </p>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-center flex-1 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border ${["admin", "super_admin"].includes(user.role) ? "bg-primary/10 text-primary border-primary/20" : "bg-muted/50 text-muted-foreground border-border"}`}
                    >
                      {user.role}
                    </span>
                    {user.status === "active" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border bg-red-500/10 text-red-600 border-red-500/20 whitespace-nowrap">
                        SUSPENDED{" "}
                        {daysLeft > 0 && <span className="opacity-80">({daysLeft}D LEFT)</span>}
                      </span>
                    )}
                  </div>

                  {/* Joined Date */}
                  <div className="hidden md:flex flex-col flex-1 shrink-0 items-center justify-center">
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                      Joined
                    </span>
                    <span className="text-xs font-medium text-foreground">{user.joined}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-end gap-1 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-none border-border/50 shrink-0">
                    {/* DETAILS TRIGGER BUTTON: Always visible so admins can view the profile */}
                    <button
                      onClick={() => setDetailsModal({ isOpen: true, user })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/50 hover:bg-secondary text-secondary-foreground text-[10px] font-bold transition-all border border-transparent hover:border-border mr-1"
                    >
                      <UserCheck size={12} /> Details
                    </button>

                    {/* THE SHIELD: Only render modification buttons if NOT a super_admin */}
                    {user.role !== "super_admin" ? (
                      <div className="flex gap-1 border-l border-border/50 pl-1">
                        <button
                          onClick={() =>
                            setRoleModal({
                              isOpen: true,
                              user,
                              newRole: user.role as "admin" | "user",
                            })
                          }
                          className="p-1.5 text-blue-500 hover:bg-blue-500/10 rounded-md transition-colors"
                          title="Change Role"
                        >
                          <Shield size={14} />
                        </button>
                        {user.status === "suspended" ? (
                          <button
                            onClick={() => setUnsuspendModal({ isOpen: true, user })}
                            className="p-1.5 text-emerald-500 hover:bg-emerald-500/10 rounded-md transition-colors"
                            title="Unsuspend User"
                          >
                            <RefreshCw size={14} />
                          </button>
                        ) : (
                          <button
                            onClick={() => setSuspendModal({ isOpen: true, user, days: 7 })}
                            className="p-1.5 text-orange-500 hover:bg-orange-500/10 rounded-md transition-colors"
                            title="Suspend User"
                          >
                            <Ban size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteModal({ isOpen: true, user, confirmText: "" })}
                          className="p-1.5 text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                          title="Delete User"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ) : (
                      /* SUPER ADMIN BADGE: Replaces the buttons so the UI looks intentional */
                      <div className="flex gap-1 border-l border-border/50 pl-2 ml-1 items-center">
                        <span className="px-2 py-1 bg-purple-600/10 text-purple-600 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-purple-600/20">
                          Protected
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================= */}
      {/* NEW: ELEGANT PROFILE DETAILS MODAL        */}
      {/* ========================================= */}
      {detailsModal.isOpen && detailsModal.user && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border/50 w-full max-w-sm sm:rounded-[2rem] rounded-t-[2rem] p-6 sm:p-8 shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200 relative">
            <button
              onClick={() => setDetailsModal({ isOpen: false, user: null })}
              className="absolute top-4 right-4 p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors"
            >
              <X size={20} />
            </button>

            {/* Avatar & Header */}
            <div className="flex flex-col items-center mb-8 mt-2">
              <div className="w-24 h-24 rounded-full border-4 border-background shadow-md mb-4 relative">
                <img
                  src={
                    detailsModal.user.profile_photo_path
                      ? `http://localhost:8000/storage/${detailsModal.user.profile_photo_path}`
                      : `https://ui-avatars.com/api/?name=${detailsModal.user.name}&background=random`
                  }
                  alt={detailsModal.user.name}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <h2 className="text-2xl font-extrabold text-foreground tracking-tight">
                {detailsModal.user.name}
              </h2>
              <p className="text-sm text-muted-foreground">{detailsModal.user.email}</p>
            </div>

            {/* Gamified Stat Cards */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {/* Total Likes */}
              <div className="bg-card border border-border/60 shadow-sm rounded-[1.25rem] p-3 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-1">
                <div className="w-8 h-8 bg-orange-500/10 text-orange-500 rounded-full flex items-center justify-center mb-2">
                  <Flame size={16} />
                </div>
                <span className="text-lg font-bold text-foreground leading-none mb-1">
                  {detailsModal.user.reactions_count || 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  Total Likes
                </span>
              </div>

              {/* Total Comments / Lvl */}
              <div className="bg-card border border-border/60 shadow-sm rounded-[1.25rem] p-3 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-1">
                <div className="w-8 h-8 bg-purple-500/10 text-purple-500 rounded-full flex items-center justify-center mb-2">
                  <Award size={16} />
                </div>
                <span className="text-lg font-bold text-foreground leading-none mb-1">
                  {detailsModal.user.comments_count || 0}
                </span>
                <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  Comments
                </span>
              </div>

              {/* Life Score (Days since joined) */}
              <div className="bg-card border border-border/60 shadow-sm rounded-[1.25rem] p-3 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-1">
                <div className="w-8 h-8 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-2">
                  <Target size={16} />
                </div>
                <span className="text-lg font-bold text-foreground leading-none mb-1">
                  {getLifeScore(detailsModal.user.created_at || detailsModal.user.joined)}
                </span>
                <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                  Profile Age
                </span>
              </div>
            </div>

            {/* Personal Data Section */}
            <div className="bg-muted/20 border border-border/50 rounded-[1.5rem] p-5">
              <h3 className="text-sm font-bold text-foreground mb-4 tracking-wide">
                Personal Data
              </h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-border/40 pb-3">
                  <span className="text-sm text-muted-foreground font-medium">Email</span>
                  <span
                    className="text-sm font-semibold text-foreground truncate max-w-[150px]"
                    title={detailsModal.user.email}
                  >
                    {detailsModal.user.email}
                  </span>
                </div>

                <div className="flex justify-between items-center border-b border-border/40 pb-3">
                  <span className="text-sm text-muted-foreground font-medium">Role</span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${(detailsModal.user.role === "admin" || detailsModal.user.role === "super_admin") ? "bg-primary/10 text-primary" : "bg-muted-foreground/10 text-muted-foreground"}`}
                  >
                    {detailsModal.user.role}
                  </span>
                </div>

                <div className="flex justify-between items-center border-b border-border/40 pb-3">
                  <span className="text-sm text-muted-foreground font-medium">Joined Date</span>
                  <span className="text-sm font-semibold text-foreground">
                    {detailsModal.user.joined}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-border/40 pb-3">
                  <span className="text-sm text-muted-foreground font-medium">Bios</span>
                  <span className="text-sm font-semibold text-foreground">
                    {detailsModal.user.bio}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground font-medium">Suspended Until</span>
                  <span
                    className={`text-sm font-semibold ${detailsModal.user.status === "suspended" ? "text-destructive" : "text-foreground"}`}
                  >
                    {detailsModal.user.status === "suspended" && detailsModal.user.suspended_until
                      ? new Date(detailsModal.user.suspended_until).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "None"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === OTHER MODALS (Suspend, Unsuspend, Role, Error) Remain Unchanged Below === */}

      {suspendModal.isOpen && suspendModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border/50 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Ban className="text-orange-500" /> Suspend {suspendModal.user.name}
              </h3>
              <button
                onClick={() => setSuspendModal({ isOpen: false, user: null, days: 7 })}
                className="p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  Total Suspend Days
                </label>
                <div className="relative">
                  <CalendarDays
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    type="number"
                    min="1"
                    value={suspendModal.days}
                    onChange={(e) =>
                      setSuspendModal({ ...suspendModal, days: parseInt(e.target.value) || 0 })
                    }
                    className="w-full pl-11 pr-4 py-3 bg-muted/30 border border-border/50 rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                  />
                </div>
              </div>
              <div className="p-4 bg-orange-500/10 rounded-xl border border-orange-500/20">
                <p className="text-sm text-orange-600 font-medium">
                  This user will be locked out of posting or commenting for exactly{" "}
                  <strong className="font-bold">{suspendModal.days} days</strong>.
                </p>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setSuspendModal({ isOpen: false, user: null, days: 7 })}
                className="flex-1 py-3 bg-muted/50 hover:bg-muted text-foreground font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmSuspend}
                disabled={suspendModal.days < 1}
                className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-orange-500/20 disabled:opacity-50"
              >
                Confirm Suspend
              </button>
            </div>
          </div>
        </div>
      )}

      {unsuspendModal.isOpen && unsuspendModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border/50 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 text-center">
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center mb-6 mx-auto rotate-12">
              <Unlock size={32} />
            </div>
            <h3 className="text-2xl font-bold text-foreground mb-2">Lift Suspension?</h3>
            <p className="text-muted-foreground mb-8">
              Are you sure you want to lift the suspension for{" "}
              <strong className="text-foreground">{unsuspendModal.user.name}</strong> early?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setUnsuspendModal({ isOpen: false, user: null })}
                className="flex-1 py-3 bg-muted/50 hover:bg-muted text-foreground font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmUnsuspend}
                className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
              >
                Yes, Unsuspend
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteModal.isOpen && deleteModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-destructive/30 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6 mx-auto">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-2xl font-bold text-foreground text-center mb-2">Delete User?</h3>
            <p className="text-muted-foreground text-center mb-6 text-sm">
              This action is permanent and cannot be undone.
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  Type{" "}
                  <strong className="text-destructive font-mono bg-destructive/10 px-1.5 py-0.5 rounded">
                    {deleteModal.user.name}
                  </strong>{" "}
                  to confirm:
                </label>
                <input
                  type="text"
                  placeholder={deleteModal.user.name}
                  value={deleteModal.confirmText}
                  onChange={(e) => setDeleteModal({ ...deleteModal, confirmText: e.target.value })}
                  className="w-full px-4 py-3 bg-muted/30 border border-border/50 rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/50"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setDeleteModal({ isOpen: false, user: null, confirmText: "" })}
                className="flex-1 py-3 bg-muted/50 hover:bg-muted text-foreground font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteModal.confirmText !== deleteModal.user.name}
                className="flex-1 py-3 bg-destructive hover:bg-destructive/90 text-white font-bold rounded-xl transition-colors shadow-lg shadow-destructive/20 disabled:opacity-50"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {roleModal.isOpen && roleModal.user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border/50 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Shield className="text-blue-500" /> Edit User Role
              </h3>
              <button
                onClick={() => setRoleModal({ isOpen: false, user: null, newRole: "user" })}
                className="p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex flex-col gap-3 mt-4">
                <label
                  className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${(roleModal.user.role === "admin" || roleModal.user.role === "super_admin") ? "bg-blue-500/10 border-blue-500" : "bg-muted/30 border-border/50 hover:bg-muted"}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={roleModal.newRole === "admin"}
                    onChange={() => setRoleModal({ ...roleModal, newRole: "admin" })}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <h4 className="font-bold text-foreground">Admin</h4>
                    <p className="text-xs text-muted-foreground">
                      Full access to manage users, posts, and settings.
                    </p>
                  </div>
                </label>
                <label
                  className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${roleModal.newRole === "user" ? "bg-blue-500/10 border-blue-500" : "bg-muted/30 border-border/50 hover:bg-muted"}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value="user"
                    checked={roleModal.newRole === "user"}
                    onChange={() => setRoleModal({ ...roleModal, newRole: "user" })}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <h4 className="font-bold text-foreground">Standard User</h4>
                    <p className="text-xs text-muted-foreground">
                      Can browse, post, and comment normally.
                    </p>
                  </div>
                </label>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setRoleModal({ isOpen: false, user: null, newRole: "user" })}
                className="flex-1 py-3 bg-muted/50 hover:bg-muted text-foreground font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmRoleUpdate}
                disabled={roleModal.newRole === roleModal.user.role}
                className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                Save Role
              </button>
            </div>
          </div>
        </div>
      )}

      {errorModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] p-8 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 text-center relative overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-32 h-32 mx-auto mb-2 text-[#FF6B8B]">
              <g transform="rotate(45 50 50) translate(0, -10)">
                <rect x="44" y="65" width="12" height="30" rx="3" fill="#F4D0B5" />
                <path
                  d="M 30 65 L 70 65 A 5 5 0 0 0 75 60 L 75 40 A 25 25 0 0 0 25 40 L 25 60 A 5 5 0 0 0 30 65 Z"
                  fill="currentColor"
                />
                <path
                  d="M 35 35 A 15 15 0 0 0 32 55"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.5"
                />
                <path
                  d="M 45 48 A 5 5 0 0 0 55 48"
                  fill="none"
                  stroke="#D84B6B"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
              <rect x="25" y="80" width="40" height="6" rx="3" fill="currentColor" />
              <rect x="70" y="80" width="10" height="6" rx="3" fill="currentColor" />
              <rect x="40" y="70" width="6" height="15" rx="3" fill="currentColor" />
              <rect x="55" y="65" width="6" height="22" rx="3" fill="currentColor" />
              <circle cx="35" cy="92" r="2.5" fill="currentColor" />
            </svg>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Oh No....</h3>
            <p className="text-gray-400 text-sm font-medium mb-8">
              We're sorry about something went wrong....
              <br />
              <span className="text-gray-500 mt-2 block">{errorModal.message}</span>
            </p>
            <button
              onClick={() => setErrorModal({ isOpen: false, message: "" })}
              className="w-full py-3.5 bg-[#FF0055] hover:bg-[#E6004C] text-white font-bold rounded-full transition-colors shadow-lg shadow-[#FF0055]/30 tracking-wide"
            >
              TRY AGAIN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageUsersPage;
