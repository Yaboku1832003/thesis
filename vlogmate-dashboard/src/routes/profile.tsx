import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
// MAKE SURE these functions are exported from your api/users.ts file!
import {
  getCurrentProfile,
  updateUserProfile,
  updateProfileImage,
  getLikedPosts,
  type User,
} from "@/lib/api/users";
import {
  User as UserIcon,
  Heart,
  Settings,
  LogOut,
  Camera,
  Flame,
  MessageCircle,
  Calendar,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "User Profile — Vlogish" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const [activeTab, setActiveTab] = useState("user-info");
  const [showPassword, setShowPassword] = useState(false);

  // --- REAL DATA STATE ---
  const [userData, setUserData] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imgKey, setImgKey] = useState(Date.now()); // Cache-buster for instant image updates

  // --- LIKED POSTS STATE ---
  const [likedPosts, setLikedPosts] = useState<any[]>([]);
  const [isLoadingLikedPosts, setIsLoadingLikedPosts] = useState(false);

  // --- UI STATES ---
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, any>>({});

  // --- FORM STATES ---
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getCurrentProfile();
        setUserData(data);
        setName(data.name || "");
        setBio(data.bio || "");
        setEmail(data.email || "");
      } catch (err: any) {
        setError(err.message || "Failed to load profile.");
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, []);

  const getLifeScore = (dateString?: string) => {
    if (!dateString) return 0;
    const joinedDate = new Date(dateString).getTime();
    const now = new Date().getTime();
    const diff = now - joinedDate;
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // --- SMART IMAGE URL HELPER ---
  const getImageUrl = (path: string) => {
    if (!path) return "";
    if (path.startsWith("http")) return path;

    // Clean the path to get just the filename
    const filename = path.split("/").pop();

    // Based on your network tab, your API runs on standard port 80!
    return `http://localhost/api/profile/avatar/${filename}?t=${imgKey}`;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file)); // Local preview
      setImgError(false);
    }
  };

  // --- LIKED POSTS HANDLER ---
  const loadLikedPosts = async () => {
    setIsLoadingLikedPosts(true);
    try {
      const json = await getLikedPosts();
      setLikedPosts(json.data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoadingLikedPosts(false);
    }
  };

  // --- UPDATE HANDLERS ---
  const handleUpdateInfo = async () => {
    setIsSaving(true);
    setFieldErrors({});
    try {
      if (selectedFile) {
        const res = await updateProfileImage(selectedFile);
        setUserData((prev) => (prev ? { ...prev, profile_photo_path: res.path } : null));
        setImgKey(Date.now()); // Force refresh
        setSelectedFile(null);
        setImagePreview(null); // Clear the local preview
      }
      const response = await updateUserProfile({ name, bio });
      setUserData(response.user);
      showSuccess("Your identity has been successfully updated!");
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        setFieldErrors({ general: err.message || "Unable to save profile changes." });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateAccount = async () => {
    setFieldErrors({});
    if (newPassword && newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: "New passwords must match securely." });
      return;
    }
    setIsSaving(true);
    try {
      const payload: any = { email };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      const response = await updateUserProfile(payload);
      setUserData(response.user);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showSuccess("Your security settings are now locked in!");
    } catch (err: any) {
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        setFieldErrors({ general: err.message || "Failed to secure account updates." });
      }
    } finally {
      setIsSaving(false);
    }
  };

  // --- LOADING SKELETON UI ---
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex justify-center p-4 sm:p-8">
        <div className="w-full max-w-6xl bg-card rounded-[2rem] shadow-sm border border-border/50 flex flex-col md:flex-row overflow-hidden min-h-[700px] animate-pulse">
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border/50 p-6 flex flex-col bg-muted/10">
            <div className="h-6 w-32 bg-muted rounded mb-10"></div>
            <div className="space-y-3">
              <div className="h-12 bg-muted rounded-xl w-full"></div>
              <div className="h-12 bg-muted rounded-xl w-full"></div>
              <div className="h-12 bg-muted rounded-xl w-full"></div>
            </div>
            <div className="mt-auto h-12 bg-muted rounded-xl w-full"></div>
          </div>
          <div className="flex-1 p-6 md:p-12 space-y-10">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-32 h-32 bg-muted rounded-full"></div>
              <div className="h-6 w-40 bg-muted rounded"></div>
              <div className="h-4 w-24 bg-muted rounded"></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="h-32 bg-muted rounded-2xl"></div>
              <div className="h-32 bg-muted rounded-2xl"></div>
              <div className="h-32 bg-muted rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !userData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="bg-destructive/10 text-destructive p-6 rounded-2xl border border-destructive/20 max-w-md text-center">
          <h3 className="font-bold text-xl mb-2">Connection Lost</h3>
          <p>{error || "We couldn't retrieve your profile data. Please try again."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex justify-center p-4 sm:p-8 relative">
      {successMessage && (
        <div className="fixed bottom-6 right-6 bg-emerald-500 text-white px-5 py-3.5 rounded-2xl shadow-xl shadow-emerald-500/30 font-bold flex items-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300 z-50">
          <CheckCircle2 size={20} />
          {successMessage}
        </div>
      )}

      <div className="w-full max-w-6xl bg-card rounded-[2rem] shadow-sm border border-border/50 flex flex-col md:flex-row overflow-hidden min-h-[700px]">
        {/* --- SIDEBAR --- */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border/50 p-6 flex flex-col justify-between bg-muted/10">
          <div>
            <h2 className="text-xl font-extrabold text-foreground mb-8 px-2 tracking-tight">
              Your Dashboard
            </h2>
            <nav className="space-y-2">
              <button
                onClick={() => setActiveTab("user-info")}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${
                  activeTab === "user-info"
                    ? "bg-background shadow-sm border border-border/50 text-purple-600 font-bold border-l-4 border-l-purple-600"
                    : "text-muted-foreground hover:bg-muted/60 font-medium"
                }`}
              >
                <UserIcon
                  size={20}
                  className={activeTab === "user-info" ? "text-purple-600" : ""}
                />
                Personal Identity
              </button>

              <button
                onClick={() => {
                  setActiveTab("liked-posts");
                  loadLikedPosts();
                }}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${
                  activeTab === "liked-posts"
                    ? "bg-background shadow-sm border border-border/50 text-purple-600 font-bold border-l-4 border-l-purple-600"
                    : "text-muted-foreground hover:bg-muted/60 font-medium"
                }`}
              >
                <Heart size={20} className={activeTab === "liked-posts" ? "text-purple-600" : ""} />
                Curated Favorites
              </button>

              <button
                onClick={() => setActiveTab("account-settings")}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${
                  activeTab === "account-settings"
                    ? "bg-background shadow-sm border border-border/50 text-purple-600 font-bold border-l-4 border-l-purple-600"
                    : "text-muted-foreground hover:bg-muted/60 font-medium"
                }`}
              >
                <ShieldCheck
                  size={20}
                  className={activeTab === "account-settings" ? "text-purple-600" : ""}
                />
                Security Hub
              </button>
            </nav>
          </div>
          <button className="flex items-center gap-3 px-4 py-3.5 text-destructive hover:bg-destructive/10 rounded-xl transition-all font-bold mt-8 md:mt-0">
            <LogOut size={20} /> Sign Out
          </button>
        </div>

        {/* --- MAIN CONTENT --- */}
        <div className="flex-1 p-6 md:p-12 overflow-y-auto">
          {/* TAB 1: USER INFO */}
          {activeTab === "user-info" && (
            <div className="max-w-3xl mx-auto animate-in fade-in duration-500">
              <div className="flex flex-col items-center mb-10 relative">
                <div className="relative group">
                  <div className="w-36 h-36 rounded-full border-4 border-background shadow-lg overflow-hidden bg-muted">
                    <img
                      src={
                        imagePreview
                          ? imagePreview
                          : userData.profile_photo_path && !imgError
                            ? getImageUrl(userData.profile_photo_path)
                            : `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name)}&background=random`
                      }
                      onError={() => setImgError(true)}
                      alt="Your Profile"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <label className="absolute bottom-1 right-2 bg-purple-600 text-white p-3 rounded-full shadow-lg hover:bg-purple-700 hover:scale-110 transition-all border-2 border-background cursor-pointer">
                    <Camera size={20} />
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
                <h3 className="text-3xl font-extrabold mt-5 tracking-tight text-foreground">
                  {userData.name}
                </h3>
                <p className="text-purple-600 bg-purple-600/10 px-3 py-1 mt-2 rounded-full text-xs font-bold uppercase tracking-widest">
                  {userData.role}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-5 mb-12">
                <div className="bg-gradient-to-br from-muted/40 to-muted/10 border border-border/50 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-sm">
                  <div className="w-12 h-12 bg-orange-500/10 text-orange-500 rounded-full flex items-center justify-center mb-3">
                    <Flame size={24} />
                  </div>
                  <span className="text-3xl font-black text-foreground">
                    {userData.reactions_count || 0}
                  </span>
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">
                    Likes
                  </span>
                </div>

                <div className="bg-gradient-to-br from-muted/40 to-muted/10 border border-border/50 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-sm">
                  <div className="w-12 h-12 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mb-3">
                    <MessageCircle size={24} />
                  </div>
                  <span className="text-3xl font-black text-foreground">
                    {userData.comments_count || 0}
                  </span>
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">
                    Total Comments
                  </span>
                </div>

                <div className="bg-gradient-to-br from-muted/40 to-muted/10 border border-border/50 rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-sm">
                  <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mb-3">
                    <Sparkles size={24} />
                  </div>
                  <span className="text-3xl font-black text-foreground">
                    {getLifeScore(userData.created_at)}
                  </span>
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">
                    Days Active
                  </span>
                </div>
              </div>

              {fieldErrors.general && (
                <div className="mb-8 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-sm font-bold flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                  {fieldErrors.general}
                </div>
              )}

              <div className="space-y-7 bg-card border border-border/40 rounded-3xl p-8 shadow-sm">
                <div>
                  <label className="font-bold text-foreground mb-2 block">Display Name</label>
                  <p className="text-xs text-muted-foreground mb-3 text-purple-600">
                    This is how you appear to the community.
                  </p>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full px-5 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground ${fieldErrors.name ? "border-destructive" : "border-border/60"}`}
                  />
                  {fieldErrors.name && (
                    <p className="text-destructive text-sm font-bold mt-2">
                      {Array.isArray(fieldErrors.name) ? fieldErrors.name[0] : fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-foreground mb-2 block">Your Story (Bio)</label>
                  <p className="text-xs text-muted-foreground mb-3 text-purple-600">
                    Share your journey, interests, or what drives you.
                  </p>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="E.g., Tech enthusiast, avid reader, and daily vlogger..."
                    className={`w-full px-5 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground resize-none ${fieldErrors.bio ? "border-destructive" : "border-border/60"}`}
                  />
                  {fieldErrors.bio && (
                    <p className="text-destructive text-sm font-bold mt-2">
                      {Array.isArray(fieldErrors.bio) ? fieldErrors.bio[0] : fieldErrors.bio}
                    </p>
                  )}
                </div>

                <div className="pt-6">
                  <button
                    onClick={handleUpdateInfo}
                    disabled={isSaving}
                    className="w-full sm:w-auto px-12 py-4 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-full transition-all shadow-xl shadow-purple-600/20 disabled:opacity-50 hover:-translate-y-1 active:translate-y-0"
                  >
                    {isSaving ? "Syncing Data..." : "Update Identity"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ACCOUNT SETTINGS */}
          {activeTab === "account-settings" && (
            <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
              <div className="mb-10">
                <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
                  Security Hub
                </h3>
                <p className="text-muted-foreground mt-2 font-medium">
                  Manage your credentials and keep your account safe.
                </p>
              </div>

              {fieldErrors.general && (
                <div className="mb-8 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-sm font-bold flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                  {fieldErrors.general}
                </div>
              )}

              <div className="space-y-8">
                <div className="bg-card border border-border/40 rounded-3xl p-8 shadow-sm">
                  <h4 className="text-xl font-bold mb-6 text-foreground flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-purple-600/10 flex items-center justify-center text-purple-600">
                      <Settings size={16} />
                    </div>
                    Contact Gateway
                  </h4>
                  <div>
                    <label className="text-sm font-bold text-foreground mb-2 block">
                      Primary Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full px-5 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground ${fieldErrors.email ? "border-destructive" : "border-border/60"}`}
                    />
                    {fieldErrors.email && (
                      <p className="text-destructive text-sm font-bold mt-2">
                        {Array.isArray(fieldErrors.email)
                          ? fieldErrors.email[0]
                          : fieldErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-card border border-border/40 rounded-3xl p-8 shadow-sm">
                  <h4 className="text-xl font-bold mb-6 text-foreground flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500">
                      <ShieldCheck size={16} />
                    </div>
                    Authentication
                  </h4>
                  <div className="space-y-6">
                    <div>
                      <label className="text-sm font-bold text-foreground mb-2 block">
                        Current Authorization Key
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter your current password"
                          className={`w-full pl-5 pr-14 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground ${fieldErrors.current_password ? "border-destructive" : "border-border/60"}`}
                        />
                        <button
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-purple-600 transition-colors"
                        >
                          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                      </div>
                      {fieldErrors.current_password && (
                        <p className="text-destructive text-sm font-bold mt-2">
                          {Array.isArray(fieldErrors.current_password)
                            ? fieldErrors.current_password[0]
                            : fieldErrors.current_password}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-border/40">
                      <div>
                        <label className="text-sm font-bold text-foreground mb-2 block">
                          New Secure Password
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="8+ characters"
                          className={`w-full px-5 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground ${fieldErrors.new_password ? "border-destructive" : "border-border/60"}`}
                        />
                        {fieldErrors.new_password && (
                          <p className="text-destructive text-sm font-bold mt-2">
                            {Array.isArray(fieldErrors.new_password)
                              ? fieldErrors.new_password[0]
                              : fieldErrors.new_password}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="text-sm font-bold text-foreground mb-2 block">
                          Confirm Sequence
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-type new password"
                          className={`w-full px-5 py-4 bg-background border rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600/50 transition-all font-medium text-foreground ${fieldErrors.confirmPassword ? "border-destructive" : "border-border/60"}`}
                        />
                        {fieldErrors.confirmPassword && (
                          <p className="text-destructive text-sm font-bold mt-2">
                            {fieldErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleUpdateAccount}
                    disabled={isSaving}
                    className="w-full sm:w-auto px-12 py-4 bg-foreground hover:bg-foreground/90 text-background font-extrabold rounded-full transition-all shadow-xl disabled:opacity-50 hover:-translate-y-1 active:translate-y-0"
                  >
                    {isSaving ? "Locking down..." : "Apply Security Protocol"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIKED POSTS */}
          {activeTab === "liked-posts" && (
            <div className="max-w-4xl mx-auto animate-in fade-in duration-500">
              <div className="flex flex-col items-center mb-12 text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-rose-500/20 to-purple-600/20 text-purple-600 rounded-full flex items-center justify-center mb-6 shadow-sm border border-purple-600/10">
                  <Heart size={48} className="drop-shadow-sm" />
                </div>
                <h3 className="text-3xl font-extrabold tracking-tight text-foreground">
                  Curated Favorites
                </h3>
                <p className="text-muted-foreground mt-3 max-w-md font-medium">
                  The content that inspired you, saved securely in your vault.
                </p>
              </div>

              {isLoadingLikedPosts ? (
                <div className="grid gap-5">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="p-6 border border-border/40 rounded-3xl bg-card flex items-center gap-6 animate-pulse"
                    >
                      <div className="w-20 h-20 rounded-2xl bg-muted flex-shrink-0"></div>
                      <div className="flex-1 space-y-4">
                        <div className="h-6 bg-muted rounded-md w-3/4"></div>
                        <div className="h-4 bg-muted rounded-md w-1/2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : likedPosts.length > 0 ? (
                <div className="grid gap-5">
                  {likedPosts.map((post) => (
                    <Link
                      to={`/post/${post.id}` as any}
                      key={post.id}
                      className="p-6 border border-border/40 rounded-3xl bg-card hover:bg-muted/10 transition-all flex items-center gap-6 group cursor-pointer block hover:shadow-md hover:border-purple-600/30"
                    >
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600/10 to-rose-500/10 flex-shrink-0 flex items-center justify-center text-purple-600 group-hover:from-purple-600 group-hover:to-purple-500 group-hover:text-white transition-all duration-300 shadow-inner">
                        <Heart size={28} className={post.is_liked ? "fill-current" : ""} />
                      </div>
                      <div className="flex-1 min-w-0 pr-4">
                        <h4 className="font-bold text-xl text-foreground truncate mb-1 group-hover:text-purple-600 transition-colors">
                          {post.title}
                        </h4>
                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                          {post.description || post.excerpt || "Dive back into this content..."}
                        </p>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-0 -translate-x-4 text-purple-600 pr-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14" />
                          <path d="m12 5 7 7-7 7" />
                        </svg>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 px-6 border-2 border-dashed border-border/60 rounded-3xl bg-muted/5">
                  <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                    <Heart size={32} />
                  </div>
                  <h4 className="text-xl font-bold text-foreground mb-2">Your vault is empty</h4>
                  <p className="text-muted-foreground font-medium max-w-sm mx-auto">
                    Start exploring the community and heart the posts that resonate with your
                    journey.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
