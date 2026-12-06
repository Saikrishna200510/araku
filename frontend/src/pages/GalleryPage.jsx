import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Camera,
  Clock,
  Download,
  Film,
  FolderPlus,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function GalleryPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { friends } = useTrip();
  const { socket, showToast } = useSocket();

  const [albums, setAlbums] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('grid');
  const [albumFilter, setAlbumFilter] = useState('all');
  const [friendFilter, setFriendFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [commentText, setCommentText] = useState('');

  const [uploadModal, setUploadModal] = useState(false);
  const [albumModal, setAlbumModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    caption: '',
    albumId: '',
    location: 'Araku Valley',
    mediaType: 'photo',
    file: null,
  });
  const [albumForm, setAlbumForm] = useState({ title: '', description: '' });

  const [apiError, setApiError] = useState('');

  const loadGallery = async () => {
    try {
      const data = await api.get('/api/gallery');
      setAlbums(data.albums);
      setPhotos(data.photos);
      setVideos(data.videos);
      if (data.albums.length > 0 && !uploadForm.albumId) {
        setUploadForm((prev) => ({ ...prev, albumId: data.albums[0].albumId }));
      }
      setApiError('');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGallery();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onNew = ({ photo }) => {
      setPhotos((prev) => (prev.some((p) => p.photoId === photo.photoId) ? prev : [photo, ...prev]));
    };
    socket.on('gallery:new', onNew);
    return () => socket.off('gallery:new', onNew);
  }, [socket]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) return;
    setUploading(true);
    try {
      const file = uploadForm.file;
      const isVideo = file.type.startsWith('video/') || uploadForm.mediaType === 'video';
      const presign = await api.post('/api/gallery/presign', {
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        mediaType: isVideo ? 'videos' : 'photos',
      });

      let publicUrl = '';
      if (presign.mode === 's3') {
        await fetch(presign.uploadUrl, {
          method: 'PUT',
          body: file,
          headers: { 'Content-Type': file.type },
        });
        publicUrl = presign.publicUrl;
      } else {
        const fd = new FormData();
        fd.append('file', file);
        const uploaded = await api.post('/api/gallery/upload-local', fd);
        publicUrl = uploaded.publicUrl;
      }

      await api.post('/api/gallery/media', {
        mediaType: isVideo ? 'video' : 'photo',
        title: uploadForm.title || file.name,
        caption: uploadForm.caption,
        url: publicUrl,
        albumId: uploadForm.albumId || 'general',
        location: uploadForm.location,
      });

      setUploadModal(false);
      setUploadForm({ title: '', caption: '', albumId: albums[0]?.albumId || '', location: 'Araku Valley', mediaType: 'photo', file: null });
      showToast('Memory Uploaded!', 'Your Araku snap is now live in the gallery.');
      loadGallery();
    } catch (err) {
      showToast('Upload Failed', err.message);
    } finally {
      setUploading(false);
    }
  };

  const createAlbum = async (e) => {
    e.preventDefault();
    await api.post('/api/gallery/albums', albumForm);
    setAlbumModal(false);
    setAlbumForm({ title: '', description: '' });
    loadGallery();
  };

  const toggleLike = async (photoId) => {
    if (!isAuthenticated) {
      showToast('Sign in required', 'Sign in to like memories.');
      return;
    }
    const res = await api.post(`/api/gallery/photos/${photoId}/like`, {});
    setPhotos((prev) => prev.map((p) => (p.photoId === photoId ? res.photo : p)));
    if (lightboxPhoto?.photoId === photoId) setLightboxPhoto(res.photo);
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !lightboxPhoto) return;
    const res = await api.post(`/api/gallery/photos/${lightboxPhoto.photoId}/comments`, {
      text: commentText,
    });
    setPhotos((prev) => prev.map((p) => (p.photoId === res.photo.photoId ? res.photo : p)));
    setLightboxPhoto(res.photo);
    setCommentText('');
  };

  const deletePhoto = async (photoId) => {
    if (!window.confirm('Delete this photo from the gallery?')) return;
    await api.del(`/api/gallery/photos/${photoId}`);
    setPhotos((prev) => prev.filter((p) => p.photoId !== photoId));
    setLightboxPhoto(null);
  };

  if (loading) return <LoadingSpinner label="Loading media vault..." />;

  const filteredPhotos = photos.filter((p) => {
    if (albumFilter !== 'all' && p.albumId !== albumFilter) return false;
    if (friendFilter !== 'all' && p.uploadedBy !== friendFilter) return false;
    if (dateFilter && p.date !== dateFilter) return false;
    return true;
  });

  const timelineGroups = filteredPhotos.reduce((acc, p) => {
    const key = p.date || 'Trip Days';
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            AWS S3 Presigned Media Vault
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Photo & Video Memories
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Upload from gallery or mobile camera, organize albums, filter by friend/date, and relive your timeline.
          </p>
        </div>

        {isAuthenticated && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setAlbumModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold transition"
            >
              <FolderPlus className="w-4 h-4" /> New Album
            </button>
            <button
              onClick={() => setUploadModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white text-sm font-bold shadow-lg"
            >
              <Upload className="w-4 h-4" /> Upload / Camera
            </button>
          </div>
        )}
      </div>

      {/* Albums Bar */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        <button
          onClick={() => setAlbumFilter('all')}
          className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
            albumFilter === 'all'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-md'
              : 'glass border-transparent'
          }`}
        >
          All Albums ({photos.length})
        </button>
        {albums.map((a) => (
          <button
            key={a.albumId}
            onClick={() => setAlbumFilter(a.albumId)}
            className={`shrink-0 flex items-center gap-2.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition ${
              albumFilter === a.albumId
                ? 'bg-orange-500 text-white border-orange-500 shadow-md'
                : 'glass border-transparent'
            }`}
          >
            <img src={resolveMediaUrl(a.coverImage)} alt={a.title} className="w-7 h-7 rounded-lg object-cover" />
            <span>{a.title}</span>
          </button>
        ))}
      </div>

      {/* Filters + View Mode Switch */}
      <GlassCard hover={false} className="flex flex-wrap items-center justify-between gap-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={friendFilter}
            onChange={(e) => setFriendFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <option value="all">All Friends</option>
            {friends.map((f) => (
              <option key={f.friendId} value={f.friendId}>
                {f.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <Calendar className="w-3.5 h-3.5 text-orange-500" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-transparent focus:outline-none"
            />
            {dateFilter && (
              <button onClick={() => setDateFilter('')} className="text-rose-500 font-bold ml-1">
                ×
              </button>
            )}
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          {[
            { id: 'grid', label: 'Photo Grid', icon: LayoutGrid },
            { id: 'timeline', label: 'Timeline', icon: Clock },
            { id: 'videos', label: `Videos (${videos.length})`, icon: Film },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => setViewMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  viewMode === m.id ? 'bg-emerald-700 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {m.label}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* VIEW: Photo Grid */}
      {viewMode === 'grid' && (
        filteredPhotos.length === 0 ? (
          <GlassCard className="text-center py-12 space-y-3">
            <ImageIcon className="w-10 h-10 mx-auto text-emerald-600" />
            <h3 className="font-display font-bold text-lg">No Photos Uploaded Yet</h3>
            <p className="text-xs text-slate-500">
              Sign in and click "Upload / Camera" to share your first trip photo!
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredPhotos.map((p) => {
              const liked = p.likes?.includes(user?.friendId);
              return (
                <GlassCard key={p.photoId} className="p-0 overflow-hidden group">
                  <div
                    onClick={() => setLightboxPhoto(p)}
                    className="relative h-56 cursor-pointer overflow-hidden"
                  >
                    <img
                      src={resolveMediaUrl(p.url)}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 bg-emerald-950/20"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <div className="font-bold text-sm truncate">{p.title}</div>
                      <div className="text-[11px] text-emerald-200">{p.uploadedByName} • {p.location}</div>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleLike(p.photoId)}
                        className={`inline-flex items-center gap-1 font-bold ${
                          liked ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500' : ''}`} /> {p.likes?.length || 0}
                      </button>
                      <button
                        onClick={() => setLightboxPhoto(p)}
                        className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300"
                      >
                        <MessageCircle className="w-4 h-4" /> {p.comments?.length || 0}
                      </button>
                    </div>
                    <a
                      href={resolveMediaUrl(p.url)}
                      download={`${p.title || 'araku-memory'}.png`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                      title="Download photo"
                    >
                      <Download className="w-4 h-4 text-emerald-600" />
                    </a>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )
      )}

      {/* VIEW: Group Memories Timeline */}
      {viewMode === 'timeline' && (
        Object.keys(timelineGroups).length === 0 ? (
          <GlassCard className="text-center py-10 text-xs text-slate-500">No timeline memories yet.</GlassCard>
        ) : (
          <div className="space-y-8 border-l-2 border-emerald-500/40 pl-6 ml-3">
            {Object.entries(timelineGroups).map(([date, list]) => (
              <div key={date} className="relative space-y-4">
                <div className="absolute -left-[33px] top-1 w-4 h-4 rounded-full bg-orange-500 ring-4 ring-white dark:ring-slate-950" />
                <h3 className="font-display font-black text-lg text-emerald-700 dark:text-emerald-400">
                  {date} ({list.length} memories)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.map((p) => (
                    <GlassCard
                      key={p.photoId}
                      onClick={() => setLightboxPhoto(p)}
                      className="p-3 cursor-pointer flex gap-3 items-center"
                    >
                      <img src={resolveMediaUrl(p.url)} alt={p.title} className="w-20 h-20 rounded-xl object-cover shrink-0 bg-emerald-950/20" />
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{p.title}</div>
                        <div className="text-xs text-slate-500">{p.uploadedByName}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">{p.caption}</p>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* VIEW: Videos */}
      {viewMode === 'videos' && (
        videos.length === 0 ? (
          <GlassCard className="text-center py-10 text-xs text-slate-500">No videos uploaded yet.</GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {videos.map((v) => (
              <GlassCard key={v.videoId} className="p-0 overflow-hidden">
                <video
                  src={resolveMediaUrl(v.url)}
                  poster={resolveMediaUrl(v.thumbnail)}
                  controls
                  className="w-full h-64 object-cover bg-black"
                />
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold font-display">{v.title}</h3>
                    <p className="text-xs text-slate-500">{v.uploadedByName} • {v.date}</p>
                  </div>
                  <a
                    href={resolveMediaUrl(v.url)}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Save
                  </a>
                </div>
              </GlassCard>
            ))}
          </div>
        )
      )}

      {/* Full-Screen Lightbox Viewer */}
      <Modal
        open={Boolean(lightboxPhoto)}
        onClose={() => setLightboxPhoto(null)}
        title={lightboxPhoto?.title || 'Memory Viewer'}
        maxWidth="max-w-4xl"
      >
        {lightboxPhoto && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center">
              <img src={resolveMediaUrl(lightboxPhoto.url)} alt={lightboxPhoto.title} className="max-h-[65vh] w-full object-contain" />
            </div>
            <div className="md:col-span-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="text-xs text-slate-500">
                  Uploaded by <span className="font-bold text-emerald-700 dark:text-emerald-400">{lightboxPhoto.uploadedByName}</span> • {lightboxPhoto.location}
                </div>
                <p className="text-sm">{lightboxPhoto.caption}</p>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => toggleLike(lightboxPhoto.photoId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 text-xs font-bold"
                  >
                    <Heart className={`w-4 h-4 ${lightboxPhoto.likes?.includes(user?.friendId) ? 'fill-rose-500' : ''}`} />
                    {lightboxPhoto.likes?.length || 0} Likes
                  </button>
                  <a
                    href={resolveMediaUrl(lightboxPhoto.url)}
                    download={`${lightboxPhoto.title}.png`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold"
                  >
                    <Download className="w-4 h-4" /> Download
                  </a>
                  {(isAdmin || user?.friendId === lightboxPhoto.uploadedBy) && (
                    <button
                      onClick={() => deletePhoto(lightboxPhoto.photoId)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 ml-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Comments</div>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {(lightboxPhoto.comments || []).map((c) => (
                    <div key={c.id} className="text-xs bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-1">{c.name}:</span>
                      {c.text}
                    </div>
                  ))}
                  {(!lightboxPhoto.comments || lightboxPhoto.comments.length === 0) && (
                    <p className="text-xs text-slate-400">No comments yet — be the first!</p>
                  )}
                </div>

                {isAuthenticated && (
                  <form onSubmit={addComment} className="flex gap-2">
                    <input
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    <button type="submit" className="p-2 rounded-xl warm-cta text-white">
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Upload Photo / Video / Mobile Camera Modal */}
      <Modal open={uploadModal} onClose={() => setUploadModal(false)} title="Upload Photo or Video">
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 cursor-pointer hover:bg-emerald-100/50 transition text-center">
              <ImageIcon className="w-7 h-7 text-emerald-600 mb-1" />
              <span className="text-xs font-bold">Choose Photo / Video</span>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                className="hidden"
              />
            </label>

            <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-orange-400 bg-orange-50/50 dark:bg-orange-950/30 cursor-pointer hover:bg-orange-100/50 transition text-center">
              <Camera className="w-7 h-7 text-orange-500 mb-1" />
              <span className="text-xs font-bold">Mobile Camera Capture</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                className="hidden"
              />
            </label>
          </div>

          {uploadForm.file && (
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/60 dark:bg-emerald-950 px-3 py-2 rounded-xl">
              Selected: {uploadForm.file.name}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">Memory Title</label>
            <input
              required
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Album</label>
              <select
                value={uploadForm.albumId}
                onChange={(e) => setUploadForm({ ...uploadForm, albumId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="general">General</option>
                {albums.map((a) => (
                  <option key={a.albumId} value={a.albumId}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Location</label>
              <input
                value={uploadForm.location}
                onChange={(e) => setUploadForm({ ...uploadForm, location: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Caption</label>
            <textarea
              rows={2}
              value={uploadForm.caption}
              onChange={(e) => setUploadForm({ ...uploadForm, caption: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={uploading || !uploadForm.file}
            className="w-full py-3 rounded-xl warm-cta text-white font-bold disabled:opacity-50"
          >
            {uploading ? 'Uploading to Vault...' : 'Publish Memory'}
          </button>
        </form>
      </Modal>

      {/* Create Album Modal */}
      <Modal open={albumModal} onClose={() => setAlbumModal(false)} title="Create New Gallery Album">
        <form onSubmit={createAlbum} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Album Name</label>
            <input
              required
              value={albumForm.title}
              onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <textarea
              rows={2}
              value={albumForm.description}
              onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-emerald-700 text-white font-bold">
            Create Album
          </button>
        </form>
      </Modal>
    </div>
  );
}
