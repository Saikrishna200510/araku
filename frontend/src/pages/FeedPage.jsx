import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, ImagePlus, MapPin, MessageCircle, Radio, Send, Trash2 } from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const EMOJIS = ['🔥', '❤️', '😂', '☕', '📸'];

export default function FeedPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { socket, setNotifications, showToast } = useSocket();

  const [posts, setPosts] = useState([]);
  const [feedNotifs, setFeedNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [content, setContent] = useState('');
  const [location, setLocation] = useState('Araku Valley');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [commentText, setCommentText] = useState({});

  const loadFeed = async () => {
    try {
      const data = await api.get('/api/feed');
      setPosts(data.posts);
      setFeedNotifs(data.notifications);
      setNotifications(data.notifications);
    } catch (err) {
      showToast('Backend Offline', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onPost = (post) => {
      setPosts((prev) => (prev.some((p) => p.postId === post.postId) ? prev : [post, ...prev]));
    };
    const onComment = (cmt) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.postId === cmt.postId && !p.comments.some((c) => c.commentId === cmt.commentId)
            ? { ...p, comments: [...p.comments, cmt] }
            : p
        )
      );
    };
    const onReaction = (react) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.postId === react.postId && !p.reactions.some((r) => r.reactionId === react.reactionId)
            ? { ...p, reactions: [...p.reactions, react] }
            : p
        )
      );
    };
    const onReactionRemoved = ({ postId, reactionId }) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.postId === postId
            ? { ...p, reactions: p.reactions.filter((r) => r.reactionId !== reactionId) }
            : p
        )
      );
    };

    socket.on('feed:post', onPost);
    socket.on('feed:comment', onComment);
    socket.on('feed:reaction', onReaction);
    socket.on('feed:reaction_removed', onReactionRemoved);
    return () => {
      socket.off('feed:post', onPost);
      socket.off('feed:comment', onComment);
      socket.off('feed:reaction', onReaction);
      socket.off('feed:reaction_removed', onReactionRemoved);
    };
  }, [socket]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const presign = await api.post('/api/gallery/presign', {
        fileName: file.name,
        contentType: file.type,
        mediaType: 'photos',
      });
      if (presign.mode === 's3') {
        await fetch(presign.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
        setImageUrl(presign.publicUrl);
      } else {
        const fd = new FormData();
        fd.append('file', file);
        const uploaded = await api.post('/api/gallery/upload-local', fd);
        setImageUrl(uploaded.publicUrl);
      }
    } catch (err) {
      showToast('Upload failed', err.message);
    } finally {
      setUploading(false);
    }
  };

  const publishPost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    await api.post('/api/feed', { content, location, image: imageUrl || null });
    setContent('');
    setImageUrl('');
  };

  const toggleReaction = async (postId, emoji) => {
    if (!isAuthenticated) {
      showToast('Sign in required', 'Sign in to react to gang updates.');
      return;
    }
    await api.post(`/api/feed/${postId}/reactions`, { emoji });
  };

  const submitComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentText[postId] || '').trim();
    if (!text) return;
    await api.post(`/api/feed/${postId}/comments`, { text });
    setCommentText((prev) => ({ ...prev, [postId]: '' }));
  };

  const markAllRead = async () => {
    await api.post('/api/feed/notifications/read-all', {});
    setFeedNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deletePost = async (postId) => {
    await api.del(`/api/feed/${postId}`);
    setPosts((prev) => prev.filter((p) => p.postId !== postId));
  };

  if (loading) return <LoadingSpinner label="Syncing live trip feed..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-7">
      {/* Main Feed Column */}
      <div className="lg:col-span-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Private Gang Feed • Real-Time Socket.IO
          </span>
          <h1 className="text-3xl font-black font-display mt-1">Live Trip Updates</h1>
        </div>

        {/* Compose Update */}
        {isAuthenticated ? (
          <GlassCard hover={false}>
            <form onSubmit={publishPost} className="space-y-3">
              <div className="flex items-start gap-3">
                <img src={resolveMediaUrl(user.avatar)} alt={user.name} className="w-10 h-10 rounded-full shrink-0" />
                <textarea
                  rows={2}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={`Share an Araku update as ${user.nickname || user.name}...`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              {imageUrl && (
                <div className="relative rounded-xl overflow-hidden max-h-56">
                  <img src={resolveMediaUrl(imageUrl)} alt="Attachment" className="w-full h-56 object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-xs font-bold"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer hover:bg-slate-200 transition">
                    <ImagePlus className="w-4 h-4 text-emerald-600" />
                    {uploading ? 'Uploading...' : 'Attach Photo'}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-orange-500" />
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="bg-transparent w-28 focus:outline-none font-medium"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl warm-cta text-white text-xs font-bold shadow"
                >
                  <Send className="w-3.5 h-3.5" /> Post Update
                </button>
              </div>
            </form>
          </GlassCard>
        ) : (
          <GlassCard hover={false} className="text-center py-6">
            <p className="text-sm font-semibold">Sign in to post updates, react with emojis, and comment with the gang!</p>
          </GlassCard>
        )}

        {/* Posts List */}
        {posts.length === 0 ? (
          <GlassCard className="text-center py-12 space-y-2">
            <Radio className="w-8 h-8 mx-auto text-emerald-600" />
            <h3 className="font-display font-bold text-lg">No Updates Posted Yet</h3>
            <p className="text-xs text-slate-500">Be the first friend to share a live update!</p>
          </GlassCard>
        ) : (
          <div className="space-y-5">
            {posts.map((post) => (
              <GlassCard key={post.postId} hover={false} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={resolveMediaUrl(post.authorAvatar)} alt={post.authorName} className="w-10 h-10 rounded-full bg-white" />
                    <div>
                      <div className="font-bold text-sm">{post.authorName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <span>{post.location}</span> •{' '}
                        <span>{new Date(post.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                  {(isAdmin || user?.friendId === post.friendId) && (
                    <button
                      onClick={() => deletePost(post.postId)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line">{post.content}</p>

                {post.image && (
                  <img
                    src={resolveMediaUrl(post.image)}
                    alt="Trip update"
                    className="w-full max-h-96 object-cover rounded-2xl border border-slate-200/70 dark:border-slate-700/70"
                  />
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {EMOJIS.map((emoji) => {
                    const count = post.reactions?.filter((r) => r.emoji === emoji).length || 0;
                    const mine = post.reactions?.some(
                      (r) => r.emoji === emoji && r.friendId === user?.friendId
                    );
                    return (
                      <button
                        key={emoji}
                        onClick={() => toggleReaction(post.postId, emoji)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border transition ${
                          mine
                            ? 'bg-orange-500/15 border-orange-500 text-orange-600 dark:text-orange-300'
                            : 'bg-slate-100 dark:bg-slate-800 border-transparent hover:border-slate-300'
                        }`}
                      >
                        {emoji} {count > 0 && count}
                      </button>
                    );
                  })}
                  <span className="ml-auto text-xs text-slate-500 flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" /> {post.comments?.length || 0} comments
                  </span>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  {(post.comments || []).map((c) => (
                    <div key={c.commentId} className="text-xs bg-slate-50 dark:bg-slate-800/70 px-3 py-2 rounded-xl">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-1.5">{c.authorName}:</span>
                      <span>{c.text}</span>
                    </div>
                  ))}

                  {isAuthenticated && (
                    <form onSubmit={(e) => submitComment(e, post.postId)} className="flex gap-2 mt-2">
                      <input
                        value={commentText[post.postId] || ''}
                        onChange={(e) => setCommentText((prev) => ({ ...prev, [post.postId]: e.target.value }))}
                        placeholder="Write a comment..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                      >
                        Reply
                      </button>
                    </form>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {/* Right Column: Real-Time Activity & Notifications */}
      <div className="lg:col-span-4 space-y-5">
        <GlassCard hover={false} className="sticky top-20 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Bell className="w-5 h-5 text-orange-500" /> Recent Activity
            </h2>
            {isAuthenticated && feedNotifs.length > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark read
              </button>
            )}
          </div>
          <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-1">
            {feedNotifs.map((n) => (
              <div
                key={n.notificationId}
                className={`p-3 rounded-xl text-xs border ${
                  n.read
                    ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/50 dark:border-slate-700/50'
                    : 'bg-orange-50/80 dark:bg-orange-950/30 border-orange-300/70 dark:border-orange-800'
                }`}
              >
                <div className="font-bold">{n.title}</div>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
              </div>
            ))}
            {feedNotifs.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No notifications yet.</p>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
