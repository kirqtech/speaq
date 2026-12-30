"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Globe2,
  Loader2,
  Lock,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { getTrackMeta } from "@/lib/languages/meta-registry";
import {
  BIO_MAX_LENGTH,
  PROFILE_DISPLAY_NAME_MAX_LENGTH,
  type OwnProfileDTO,
  type ProfileSearchItemDTO,
  type PublicProfileDTO,
} from "@/lib/profile";
import { BidiText } from "./BidiText";
import {
  Badge,
  Button,
  DialogShell,
  Eyebrow,
  GroupedList,
  HeroSurface,
  ListRow,
  MetricValue,
  SectionTitle,
  SegmentedControl,
  SurfaceCard,
  TonalCell,
} from "./ui";

type ProfileTabId = "overview" | "discover" | "connections";
type ConnectionKind = "following" | "followers";

export interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onDisplayNameSynced?: (displayName: string) => void;
}

function getTimezoneParam(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || String(-new Date().getTimezoneOffset());
  } catch {
    return String(-new Date().getTimezoneOffset());
  }
}

function avatarInitial(name: string | null | undefined, fallback = "S"): string {
  const trimmed = name?.trim() ?? "";
  if (!trimmed) return fallback;
  return trimmed.charAt(0).toUpperCase();
}

function DialectDots({ dialectIds }: { dialectIds: string[] }) {
  if (dialectIds.length === 0) return null;
  return (
    <span className="inline-flex items-center gap-1" aria-label="Active dialects">
      {dialectIds.slice(0, 5).map((id) => {
        const track = getTrackMeta(id);
        return (
          <span
            key={id}
            title={track.name}
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: track.accent }}
          />
        );
      })}
    </span>
  );
}

export function ProfileModal({
  open,
  onClose,
  onDisplayNameSynced,
}: ProfileModalProps) {
  const [tab, setTab] = useState<ProfileTabId>("overview");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<OwnProfileDTO | null>(null);

  // Edit form state
  const [displayNameDraft, setDisplayNameDraft] = useState("");
  const [handleDraft, setHandleDraft] = useState("");
  const [bioDraft, setBioDraft] = useState("");
  const [isPublicDraft, setIsPublicDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(
    null
  );

  // Discover state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<ProfileSearchItemDTO[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Connections state
  const [connectionKind, setConnectionKind] = useState<ConnectionKind>("following");
  const [connections, setConnections] = useState<ProfileSearchItemDTO[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);

  // Viewed public learner profile state
  const [viewingHandle, setViewingHandle] = useState<string | null>(null);
  const [viewedProfile, setViewedProfile] = useState<PublicProfileDTO | null>(null);
  const [viewedLoading, setViewedLoading] = useState(false);
  const [viewedError, setViewedError] = useState<string | null>(null);

  // Per-handle follow mutation state
  const [followBusyHandle, setFollowBusyHandle] = useState<string | null>(null);
  const [followError, setFollowError] = useState<string | null>(null);

  const syncDrafts = useCallback((next: OwnProfileDTO) => {
    setDisplayNameDraft(next.displayName);
    setHandleDraft(next.handle ?? "");
    setBioDraft(next.bio ?? "");
    setIsPublicDraft(next.isPublic);
  }, []);

  const loadOwnProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const tz = encodeURIComponent(getTimezoneParam());
      const res = await fetch(`/api/profile?tz=${tz}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.profile) {
        setLoadError(data?.error ?? "Could not load your profile.");
        return;
      }
      setProfile(data.profile as OwnProfileDTO);
      syncDrafts(data.profile as OwnProfileDTO);
    } catch {
      setLoadError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [syncDrafts]);

  const loadConnections = useCallback(async (kind: ConnectionKind) => {
    setConnectionsLoading(true);
    setConnectionsError(null);
    try {
      const tz = encodeURIComponent(getTimezoneParam());
      const res = await fetch(`/api/profile?tz=${tz}&list=${kind}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setConnectionsError(data?.error ?? "Could not load connections.");
        return;
      }
      if (data?.profile) setProfile(data.profile as OwnProfileDTO);
      setConnections(Array.isArray(data?.connections) ? (data.connections as ProfileSearchItemDTO[]) : []);
    } catch {
      setConnectionsError("Could not load connections right now.");
    } finally {
      setConnectionsLoading(false);
    }
  }, []);

  const openPublicProfile = useCallback(async (handle: string) => {
    setViewingHandle(handle);
    setViewedProfile(null);
    setViewedLoading(true);
    setViewedError(null);
    setFollowError(null);
    try {
      const tz = encodeURIComponent(getTimezoneParam());
      const res = await fetch(`/api/profile/${encodeURIComponent(handle)}?tz=${tz}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.profile) {
        setViewedError(
          res.status === 404
            ? "This profile is private or does not exist."
            : (data?.error ?? "Could not load profile.")
        );
        return;
      }
      setViewedProfile(data.profile as PublicProfileDTO);
    } catch {
      setViewedError("Could not load profile right now.");
    } finally {
      setViewedLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setTab("overview");
    setViewingHandle(null);
    setViewedProfile(null);
    setViewedError(null);
    setSaveFeedback(null);
    setFollowError(null);
    void loadOwnProfile();
  }, [open, loadOwnProfile]);

  useEffect(() => {
    if (!open || tab !== "connections") return;
    void loadConnections(connectionKind);
  }, [open, tab, connectionKind, loadConnections]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !profile) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayNameDraft.trim() || null,
          handle: handleDraft.trim() || null,
          bio: bioDraft.trim() || null,
          isPublic: isPublicDraft,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.profile) {
        setSaveFeedback({
          kind: "err",
          text: data?.error ?? "Could not save your profile.",
        });
        return;
      }
      const next = data.profile as OwnProfileDTO;
      setProfile(next);
      syncDrafts(next);
      if (data.displayName && onDisplayNameSynced) {
        onDisplayNameSynced(String(data.displayName));
      }
      setSaveFeedback({ kind: "ok", text: "Profile saved." });
    } catch {
      setSaveFeedback({ kind: "err", text: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q || searchLoading) return;
    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/profile/search?q=${encodeURIComponent(q)}&limit=12`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSearchError(data?.error ?? "Search failed.");
        return;
      }
      setSearchResults(
        Array.isArray(data?.profiles) ? (data.profiles as ProfileSearchItemDTO[]) : []
      );
    } catch {
      setSearchError("Could not search learners right now.");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleToggleFollow = async (targetHandle: string, currentlyFollowing: boolean) => {
    if (followBusyHandle) return;
    setFollowBusyHandle(targetHandle);
    setFollowError(null);
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(targetHandle)}/follow`, {
        method: currentlyFollowing ? "DELETE" : "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setFollowError(data?.error ?? "Could not update follow status.");
        return;
      }
      const nextFollowing = Boolean(data?.isFollowing);
      const nextFollowersCount =
        typeof data?.followersCount === "number" ? data.followersCount : undefined;

      setSearchResults((prev) =>
        prev.map((item) =>
          item.handle === targetHandle
            ? {
                ...item,
                isFollowing: nextFollowing,
                followersCount: nextFollowersCount ?? item.followersCount,
              }
            : item
        )
      );
      setConnections((prev) =>
        prev.map((item) =>
          item.handle === targetHandle
            ? {
                ...item,
                isFollowing: nextFollowing,
                followersCount: nextFollowersCount ?? item.followersCount,
              }
            : item
        )
      );
      setViewedProfile((prev) =>
        prev && prev.handle === targetHandle
          ? {
              ...prev,
              isFollowing: nextFollowing,
              followersCount: nextFollowersCount ?? prev.followersCount,
            }
          : prev
      );
      setProfile((prev) =>
        prev && nextFollowing !== currentlyFollowing
          ? {
              ...prev,
              followingCount: Math.max(0, prev.followingCount + (nextFollowing ? 1 : -1)),
            }
          : prev
      );
    } catch {
      setFollowError("Network error while updating follow status.");
    } finally {
      setFollowBusyHandle(null);
    }
  };

  const isDirty = Boolean(
    profile &&
      (displayNameDraft.trim() !== profile.displayName ||
        handleDraft.trim().replace(/^@+/, "").toLowerCase() !== (profile.handle ?? "") ||
        bioDraft.trim() !== (profile.bio ?? "") ||
        isPublicDraft !== profile.isPublic)
  );

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow="Learner profile"
      title={viewingHandle ? `@${viewingHandle}` : "Profile & Following"}
      subtitle={
        viewingHandle
          ? "Public learner snapshot"
          : "Private by default. Share only what you choose."
      }
    >
      {viewingHandle ? (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setViewingHandle(null);
                setViewedProfile(null);
                setViewedError(null);
              }}
              className="min-h-[44px]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
          </div>

          {viewedLoading ? (
            <div className="flex min-h-[12rem] items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            </div>
          ) : viewedError || !viewedProfile ? (
            <SurfaceCard className="p-6 text-center">
              <Lock className="mx-auto mb-2 h-5 w-5 text-[var(--muted)]" aria-hidden="true" />
              <p className="m-0 text-[0.9rem] text-[var(--text-soft)]">
                {viewedError ?? "This profile is private or does not exist."}
              </p>
            </SurfaceCard>
          ) : (
            <div className="flex flex-col gap-5">
              <HeroSurface className="p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--panel-raised)] font-display-serif text-[1.25rem] text-[var(--text)]"
                    >
                      {avatarInitial(viewedProfile.displayName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display-serif m-0 truncate text-[1.35rem] leading-tight text-[var(--text)]">
                          <BidiText text={viewedProfile.displayName} />
                        </h3>
                        <Badge tone={viewedProfile.isPublic ? "accent" : "neutral"} size="xs">
                          {viewedProfile.isPublic ? "Public" : "Private"}
                        </Badge>
                      </div>
                      <p className="m-0 mt-0.5 text-[12.5px] text-[var(--muted)]">
                        @{viewedProfile.handle}
                      </p>
                      {viewedProfile.bio && (
                        <p className="m-0 mt-2 text-[0.88rem] leading-relaxed text-[var(--text-soft)]">
                          <BidiText text={viewedProfile.bio} />
                        </p>
                      )}
                    </div>
                  </div>

                  {!viewedProfile.isOwner && (
                    <Button
                      variant={viewedProfile.isFollowing ? "ghost" : "primary"}
                      loading={followBusyHandle === viewedProfile.handle}
                      onClick={() =>
                        void handleToggleFollow(viewedProfile.handle, viewedProfile.isFollowing)
                      }
                      className="min-h-[44px] shrink-0"
                    >
                      {viewedProfile.isFollowing ? (
                        <>
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" aria-hidden="true" />
                          Follow
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {followError && (
                  <p role="alert" className="m-0 mt-3 text-[12.5px] text-[var(--error-strong)]">
                    {followError}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-4 sm:grid-cols-4">
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Streak</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {viewedProfile.stats.streak}d
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Activity XP</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {viewedProfile.stats.activityXp.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Followers</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {viewedProfile.followersCount.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Following</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {viewedProfile.followingCount.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                </div>
              </HeroSurface>

              <section className="flex flex-col gap-2.5">
                <SectionTitle>Active dialects</SectionTitle>
                {viewedProfile.stats.activeDialects.length === 0 ? (
                  <p className="m-0 text-[0.86rem] text-[var(--muted)]">
                    No active dialects yet.
                  </p>
                ) : (
                  <GroupedList>
                    {viewedProfile.stats.activeDialects.map((dialect) => {
                      const track = getTrackMeta(dialect.dialectId);
                      return (
                        <ListRow
                          key={dialect.dialectId}
                          leading={
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ background: track.accent }}
                            />
                          }
                          title={<BidiText text={track.name} />}
                          subtitle={`${dialect.cardsReviewed.toLocaleString()} reviews logged`}
                          trailing={
                            <span className="text-[12.5px] tabular-nums text-[var(--muted)]">
                              {dialect.cardsCount.toLocaleString()} cards
                            </span>
                          }
                        />
                      );
                    })}
                  </GroupedList>
                )}
              </section>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <SegmentedControl<ProfileTabId>
            ariaLabel="Profile sections"
            variant="quiet"
            fullWidth
            value={tab}
            onChange={(next) => {
              setTab(next);
              setFollowError(null);
            }}
            items={[
              { id: "overview", label: "Overview" },
              { id: "discover", label: "Discover" },
              {
                id: "connections",
                label: "Following",
                count: profile ? profile.followingCount : undefined,
              },
            ]}
          />

          {followError && (
            <p role="alert" className="m-0 text-[12.5px] text-[var(--error-strong)]">
              {followError}
            </p>
          )}

          {loading && !profile ? (
            <div className="flex min-h-[14rem] items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            </div>
          ) : loadError && !profile ? (
            <SurfaceCard className="flex flex-col items-center gap-3 p-6 text-center">
              <p className="m-0 text-[0.88rem] text-[var(--text-soft)]">{loadError}</p>
              <Button variant="primary" onClick={() => void loadOwnProfile()}>
                Retry
              </Button>
            </SurfaceCard>
          ) : tab === "overview" && profile ? (
            <div className="flex flex-col gap-6">
              {/* Single HeroSurface per view */}
              <HeroSurface className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--panel-raised)] font-display-serif text-[1.25rem] text-[var(--text)]"
                    >
                      {avatarInitial(profile.displayName, avatarInitial(profile.username))}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display-serif m-0 truncate text-[1.35rem] leading-tight text-[var(--text)]">
                          <BidiText text={profile.displayName} />
                        </h3>
                        <Badge tone={profile.isPublic ? "accent" : "neutral"} size="xs">
                          {profile.isPublic ? "Public" : "Private"}
                        </Badge>
                      </div>
                      <p className="m-0 mt-0.5 text-[12.5px] text-[var(--muted)]">
                        {profile.handle ? `@${profile.handle}` : "No public handle claimed yet"}
                      </p>
                      {profile.bio && (
                        <p className="m-0 mt-2 text-[0.86rem] leading-relaxed text-[var(--text-soft)]">
                          <BidiText text={profile.bio} />
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-4 sm:grid-cols-4">
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Streak</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {profile.stats.streak}d
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Activity XP</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {profile.stats.activityXp.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Followers</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {profile.followersCount.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                  <TonalCell tone="quiet" className="p-3">
                    <Eyebrow>Following</Eyebrow>
                    <MetricValue size="md" className="mt-1 block">
                      {profile.followingCount.toLocaleString()}
                    </MetricValue>
                  </TonalCell>
                </div>

                <p className="m-0 mt-3 text-[11.5px] text-[var(--faint)]">
                  Activity XP reflects real completed reviews, lessons, and tutor turns on your
                  account.
                </p>
              </HeroSurface>

              {/* Active dialects */}
              <section className="flex flex-col gap-2.5">
                <SectionTitle>Active dialects</SectionTitle>
                {profile.stats.activeDialects.length === 0 ? (
                  <p className="m-0 text-[0.86rem] text-[var(--muted)]">
                    Complete a lesson or review session to see your active dialects here.
                  </p>
                ) : (
                  <GroupedList>
                    {profile.stats.activeDialects.map((dialect) => {
                      const track = getTrackMeta(dialect.dialectId);
                      return (
                        <ListRow
                          key={dialect.dialectId}
                          leading={
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ background: track.accent }}
                            />
                          }
                          title={<BidiText text={track.name} />}
                          subtitle={`${dialect.cardsReviewed.toLocaleString()} reviews logged`}
                          trailing={
                            <span className="text-[12.5px] tabular-nums text-[var(--muted)]">
                              {dialect.cardsCount.toLocaleString()} cards
                            </span>
                          }
                        />
                      );
                    })}
                  </GroupedList>
                )}
              </section>

              {/* Edit profile & privacy controls */}
              <SurfaceCard className="p-4 sm:p-5">
                <form onSubmit={(e) => void handleSaveProfile(e)} className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <SectionTitle>Profile & privacy</SectionTitle>
                      <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                        {isPublicDraft
                          ? "Visible when public: display name, @handle, bio, active dialects, streak, and Activity XP."
                          : "Hidden from search and strangers. Private profiles return 404 to everyone except you."}
                      </p>
                    </div>
                  </div>

                  <SegmentedControl<"private" | "public">
                    ariaLabel="Profile visibility"
                    fullWidth
                    value={isPublicDraft ? "public" : "private"}
                    onChange={(next) => {
                      setIsPublicDraft(next === "public");
                      setSaveFeedback(null);
                    }}
                    items={[
                      {
                        id: "private",
                        label: (
                          <span className="inline-flex items-center gap-1.5">
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            Private
                          </span>
                        ),
                      },
                      {
                        id: "public",
                        label: (
                          <span className="inline-flex items-center gap-1.5">
                            <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Public
                          </span>
                        ),
                      },
                    ]}
                  />

                  <p className="m-0 text-[11.5px] leading-relaxed text-[var(--faint)]">
                    Always private: your login username, BYOK API key, raw session logs, and
                    account settings.
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-medium text-[var(--muted)]">
                        Display name
                      </span>
                      <input
                        type="text"
                        value={displayNameDraft}
                        onChange={(e) => {
                          setDisplayNameDraft(e.target.value);
                          setSaveFeedback(null);
                        }}
                        maxLength={PROFILE_DISPLAY_NAME_MAX_LENGTH}
                        placeholder="Your name"
                        className="min-h-[44px] w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-raised)] px-3 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-[12px] font-medium text-[var(--muted)]">Handle</span>
                      <div className="flex min-h-[44px] items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-raised)] px-3 focus-within:border-[var(--accent)]">
                        <span className="mr-1 text-[16px] text-[var(--faint)]">@</span>
                        <input
                          type="text"
                          value={handleDraft}
                          onChange={(e) => {
                            setHandleDraft(e.target.value);
                            setSaveFeedback(null);
                          }}
                          maxLength={24}
                          placeholder="your_handle"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          className="min-h-[42px] min-w-0 flex-1 bg-transparent text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none"
                        />
                      </div>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-medium text-[var(--muted)]">Bio</span>
                      <span className="text-[11px] tabular-nums text-[var(--faint)]">
                        {bioDraft.length}/{BIO_MAX_LENGTH}
                      </span>
                    </div>
                    <textarea
                      value={bioDraft}
                      onChange={(e) => {
                        setBioDraft(e.target.value);
                        setSaveFeedback(null);
                      }}
                      rows={2}
                      maxLength={BIO_MAX_LENGTH}
                      placeholder="What dialects are you focusing on?"
                      className="min-h-[76px] w-full resize-none rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-raised)] px-3 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {saveFeedback ? (
                      <span
                        role="status"
                        className={`text-[12.5px] font-medium ${
                          saveFeedback.kind === "ok"
                            ? "text-[var(--correct-strong)]"
                            : "text-[var(--error-strong)]"
                        }`}
                      >
                        {saveFeedback.text}
                      </span>
                    ) : (
                      <span className="text-[11.5px] text-[var(--faint)]">
                        Handles use 3–24 lowercase letters, numbers, or underscores.
                      </span>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      loading={saving}
                      disabled={!isDirty}
                      className="min-h-[44px]"
                    >
                      Save profile
                    </Button>
                  </div>
                </form>
              </SurfaceCard>
            </div>
          ) : tab === "discover" ? (
            <div className="flex flex-col gap-4">
              <form onSubmit={(e) => void handleSearch(e)} className="flex items-center gap-2">
                <div className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--panel-raised)] px-3 focus-within:border-[var(--accent)]">
                  <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search public learners by @handle or name"
                    aria-label="Search public learners"
                    className="min-h-[42px] min-w-0 flex-1 bg-transparent text-[16px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  loading={searchLoading}
                  disabled={!searchQuery.trim()}
                  className="min-h-[44px] shrink-0"
                >
                  Search
                </Button>
              </form>

              <p className="m-0 text-[12px] text-[var(--muted)]">
                Only learners who have set their profile to Public appear in search.
              </p>

              {searchError && (
                <p role="alert" className="m-0 text-[12.5px] text-[var(--error-strong)]">
                  {searchError}
                </p>
              )}

              {searchResults.length > 0 ? (
                <GroupedList>
                  {searchResults.map((item) => (
                    <div
                      key={item.handle}
                      className="flex min-h-[64px] items-center justify-between gap-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => void openPublicProfile(item.handle)}
                        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--panel-raised)] font-display-serif text-[1rem] text-[var(--text)]"
                        >
                          {avatarInitial(item.displayName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.92rem] font-semibold text-[var(--text)]">
                            <BidiText text={item.displayName} />
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
                            <span>@{item.handle}</span>
                            <DialectDots dialectIds={item.activeDialectIds} />
                          </span>
                        </span>
                      </button>

                      <Button
                        size="sm"
                        variant={item.isFollowing ? "ghost" : "primary"}
                        loading={followBusyHandle === item.handle}
                        onClick={() => void handleToggleFollow(item.handle, item.isFollowing)}
                        className="min-h-[44px] shrink-0"
                      >
                        {item.isFollowing ? "Following" : "Follow"}
                      </Button>
                    </div>
                  ))}
                </GroupedList>
              ) : hasSearched && !searchLoading && !searchError ? (
                <div className="py-8 text-center">
                  <Users className="mx-auto mb-2 h-5 w-5 text-[var(--faint)]" aria-hidden="true" />
                  <p className="m-0 text-[0.88rem] text-[var(--muted)]">
                    No public learners matched that search.
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <SegmentedControl<ConnectionKind>
                ariaLabel="Connection list type"
                variant="quiet"
                fullWidth
                value={connectionKind}
                onChange={setConnectionKind}
                items={[
                  {
                    id: "following",
                    label: "Following",
                    count: profile?.followingCount,
                  },
                  {
                    id: "followers",
                    label: "Followers",
                    count: profile?.followersCount,
                  },
                ]}
              />

              {connectionsError && (
                <p role="alert" className="m-0 text-[12.5px] text-[var(--error-strong)]">
                  {connectionsError}
                </p>
              )}

              {connectionsLoading ? (
                <div className="flex min-h-[10rem] items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
                </div>
              ) : connections.length === 0 ? (
                <div className="py-8 text-center">
                  <Users className="mx-auto mb-2 h-5 w-5 text-[var(--faint)]" aria-hidden="true" />
                  <p className="m-0 text-[0.88rem] text-[var(--muted)]">
                    {connectionKind === "following"
                      ? "You are not following any public learners yet."
                      : "No public followers yet."}
                  </p>
                </div>
              ) : (
                <GroupedList>
                  {connections.map((item) => (
                    <div
                      key={item.handle}
                      className="flex min-h-[64px] items-center justify-between gap-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => void openPublicProfile(item.handle)}
                        className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--panel-raised)] font-display-serif text-[1rem] text-[var(--text)]"
                        >
                          {avatarInitial(item.displayName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.92rem] font-semibold text-[var(--text)]">
                            <BidiText text={item.displayName} />
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
                            <span>@{item.handle}</span>
                            <DialectDots dialectIds={item.activeDialectIds} />
                          </span>
                        </span>
                      </button>

                      <Button
                        size="sm"
                        variant={item.isFollowing ? "ghost" : "primary"}
                        loading={followBusyHandle === item.handle}
                        onClick={() => void handleToggleFollow(item.handle, item.isFollowing)}
                        className="min-h-[44px] shrink-0"
                      >
                        {item.isFollowing ? "Following" : "Follow"}
                      </Button>
                    </div>
                  ))}
                </GroupedList>
              )}
            </div>
          )}
        </div>
      )}
    </DialogShell>
  );
}
