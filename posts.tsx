/**
 * Selling and community activities: forms, cards, details, prices, and dates.
 * One of the three app parts prepared for GitHub: login, home, and posts.
 */
import { StyleSheet, Pressable, Image, Text, View, KeyboardAvoidingView, Platform, ScrollView, Switch, Alert, ActivityIndicator } from 'react-native';
import { colors, shadow } from '@/src/theme';
import { Ionicons } from '@expo/vector-icons';
import { formatAgo, oneParam } from '@/src/format';
import type { SalePost, ActivityPost, Post, Currency, SaleIntent } from '@/src/types';
import { areaById, AVAILABILITY, CONDITIONS } from '@/src/areas';
import { Avatar, PrimaryButton, ChoiceRow, ErrorText, Field, ScreenHeader, EmptyState, RequireReadyUser } from '@/components/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { PhotoPicker } from '@/components/photos';
import { repo } from '@/src/data';
import { friendlyError } from '@/src/errors';
import { useSession } from '@/src/session';
import { useSavedIds, useUserPosts, useAreaPosts, useJoinedIds } from '@/src/hooks';

// home/card-styles.ts
export const cardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F3F1EE',
    ...shadow,
  },
  thumbWrap: { position: 'relative' },
  thumb: { width: 92, height: 92, borderRadius: 14, backgroundColor: colors.chip },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(27,39,68,0.82)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  wanted: { backgroundColor: colors.coral },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '700' },
  body: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  price: { marginTop: 4, fontSize: 18, fontWeight: '800', color: colors.coral },
  meta: { flex: 1, fontSize: 13, color: colors.textSecondary },
  leaving: { color: colors.coral, fontWeight: '600' },
  ago: { marginTop: 2, fontSize: 12, color: colors.textMuted },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.coralSoft,
    borderLeftWidth: 3,
    borderLeftColor: colors.coral,
    borderRadius: 4,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  pillText: { color: colors.coral, fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  track: { flex: 1, height: 6, borderRadius: 99, backgroundColor: '#F3E7E1', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.coral, borderRadius: 99 },
  viewPill: { backgroundColor: '#F3F2EF', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  viewText: { fontSize: 13, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  chip: { backgroundColor: colors.chip, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  chipOn: { backgroundColor: colors.coral },
  chipText: { color: colors.text, fontWeight: '700' },
  chipTextOn: { color: colors.white },
});

// home/bookmark-button.tsx
export function BookmarkButton({ saved, onPress }: { saved: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={saved ? 'Unsave' : 'Save'} hitSlop={8} onPress={onPress}>
      <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? colors.coral : '#9AA1AE'} />
    </Pressable>
  );
}

// selling/price.ts
export function formatMoney(price: number) {
  return Number.isInteger(price) ? String(price) : price.toFixed(2);
}

export function formatPrice(price: number, intent: 'sell' | 'buy' = 'sell', currency: 'USD' | 'KRW' = 'USD') {
  if (price <= 0) return intent === 'buy' ? 'Wanted' : 'Free';
  const amount = currency === 'KRW' ? `₩${Math.round(price).toLocaleString('en-US')}` : `$${formatMoney(price)}`;
  return intent === 'buy' ? `Budget ${amount}` : amount;
}

// community/when.ts
function formatTime(date: Date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatEventWhen(startsAt: number, endsAt: number | null) {
  const start = new Date(startsAt);
  const date = start.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  if (!endsAt) return `${date} · ${formatTime(start)}`;
  return `${date} · ${formatTime(start)} – ${formatTime(new Date(endsAt))}`;
}

export function formatEventShort(startsAt: number) {
  const start = new Date(startsAt);
  const day = start.toLocaleDateString('en-US', { weekday: 'short' });
  return `${day} · ${formatTime(start)}`;
}

export function toDateInput(timestamp: number) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function toTimeInput(timestamp: number) {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function combineDateTime(date: string, time: string): number | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!dateMatch || !timeMatch) return null;
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (hours > 23 || minutes > 59) return null;
  const value = new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]), hours, minutes, 0, 0);
  if (Number.isNaN(value.getTime())) return null;
  if (value.getMonth() !== Number(dateMatch[2]) - 1 || value.getDate() !== Number(dateMatch[3])) return null;
  return value.getTime();
}

/** Next occurrence of a weekday (0 Sunday–6 Saturday) at a given time. */
export function upcoming(weekday: number, hour: number, minute = 0) {
  const now = new Date();
  const next = new Date(now);
  const delta = (weekday - now.getDay() + 7) % 7;
  next.setDate(now.getDate() + delta);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 7);
  return next.getTime();
}

// selling/sale-card.tsx
export function SaleCard({
  post,
  saved,
  onPress,
  onToggleSave,
}: {
  post: SalePost;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={cardStyles.card}>
      <View style={cardStyles.thumbWrap}>
        {post.imageUrls[0] ? (
          <Image source={{ uri: post.imageUrls[0] }} style={cardStyles.thumb} />
        ) : (
          <View style={[cardStyles.thumb, cardStyles.thumbEmpty]}>
            <Ionicons name="image-outline" size={22} color={colors.textMuted} />
          </View>
        )}
        {post.status === 'sold' ? (
          <View style={cardStyles.badge}>
            <Text style={cardStyles.badgeText}>Sold</Text>
          </View>
        ) : null}
        {post.intent === 'buy' ? (
          <View style={[cardStyles.badge, cardStyles.wanted]}>
            <Text style={cardStyles.badgeText}>Wanted</Text>
          </View>
        ) : null}
      </View>
      <View style={cardStyles.body}>
        <View style={cardStyles.titleRow}>
          <Text style={cardStyles.title} numberOfLines={2}>
            {post.title}
          </Text>
          <BookmarkButton saved={saved} onPress={onToggleSave} />
        </View>
        <Text style={[cardStyles.price, post.status === 'sold' && { color: colors.sold }]}>
          {formatPrice(post.price, post.intent, post.currency ?? 'USD')}
        </Text>
        <Text style={[cardStyles.meta, post.leavingSoon && cardStyles.leaving]}>
          {post.leavingSoon ? 'Leaving soon' : formatAgo(post.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}

// community/activity-card.tsx
export function ActivityCard({
  post,
  saved,
  onPress,
  onToggleSave,
}: {
  post: ActivityPost;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}) {
  const spots = Math.max(0, post.capacity - post.joinedCount);
  const progress = post.capacity > 0 ? Math.min(1, post.joinedCount / post.capacity) : 0;
  return (
    <Pressable onPress={onPress} style={cardStyles.card}>
      {post.imageUrls[0] ? (
        <Image source={{ uri: post.imageUrls[0] }} style={cardStyles.thumb} />
      ) : (
        <View style={[cardStyles.thumb, cardStyles.thumbEmpty]}>
          <Ionicons name="people-outline" size={22} color={colors.textMuted} />
        </View>
      )}
      <View style={cardStyles.body}>
        <View style={cardStyles.pill}>
          <Text style={cardStyles.pillText}>ACTIVITY</Text>
        </View>
        <View style={cardStyles.titleRow}>
          <Text style={cardStyles.title} numberOfLines={2}>
            {post.title}
          </Text>
          <BookmarkButton saved={saved} onPress={onToggleSave} />
        </View>
        <View style={cardStyles.metaRow}>
          <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
          <Text style={cardStyles.meta}>{formatEventShort(post.startsAt)}</Text>
        </View>
        <View style={cardStyles.metaRow}>
          <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
          <Text style={cardStyles.meta} numberOfLines={1}>
            {post.venue}
          </Text>
        </View>
        <View style={cardStyles.metaRow}>
          <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
          <Text style={cardStyles.meta}>
            {post.joinedCount}/{post.capacity} joined · {spots} spots left
          </Text>
        </View>
        <Text style={cardStyles.ago}>Posted {formatAgo(post.createdAt)}</Text>
        <View style={cardStyles.progressRow}>
          <View style={cardStyles.track}>
            <View style={[cardStyles.fill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={cardStyles.viewPill}>
            <Text style={cardStyles.viewText}>View</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// home/feed.tsx
export function PostCard(props: {
  post: Post;
  saved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
}) {
  if (props.post.type === 'sale') return <SaleCard {...props} post={props.post} />;
  return <ActivityCard {...props} post={props.post} />;
}

export function FilterChips({
  value,
  onChange,
}: {
  value: 'all' | 'sale' | 'activity';
  onChange: (value: 'all' | 'sale' | 'activity') => void;
}) {
  const items = [
    { id: 'all', label: 'All' },
    { id: 'sale', label: 'For sale' },
    { id: 'activity', label: 'Activities' },
  ] as const;
  return (
    <View style={cardStyles.chips}>
      {items.map((item) => {
        const active = value === item.id;
        return (
          <Pressable key={item.id} onPress={() => onChange(item.id)} style={[cardStyles.chip, active && cardStyles.chipOn]}>
            <Text style={[cardStyles.chipText, active && cardStyles.chipTextOn]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// selling/sale-detail.tsx
export function SaleDetail({ post }: { post: SalePost }) {
  const area = areaById(post.areaId);
  const status = post.intent === 'buy' ? 'Wanted' : post.status === 'sold' ? 'Sold' : 'Available';
  const statusOn = post.intent === 'sell' && post.status === 'available';
  return (
    <>
      <View style={styles_saleDetail.priceRow}>
        <Text style={styles_saleDetail.price}>{formatPrice(post.price, post.intent, post.currency ?? 'USD')}</Text>
        <View style={[styles_saleDetail.status, statusOn ? styles_saleDetail.statusOn : styles_saleDetail.statusOff]}>
          <View style={[styles_saleDetail.statusDot, { backgroundColor: statusOn ? colors.green : colors.sold }]} />
          <Text style={[styles_saleDetail.statusText, { color: statusOn ? colors.green : colors.sold }]}>{status}</Text>
        </View>
      </View>
      <Text style={styles_saleDetail.posted}>
        {area.label.split(',')[0]} · Posted {formatAgo(post.createdAt)}
      </Text>
      <Text style={styles_saleDetail.section}>{post.intent === 'buy' ? 'About this request' : 'About this item'}</Text>
      <Text style={styles_saleDetail.description}>{post.description}</Text>
      <Meta label={post.intent === 'buy' ? 'Preferred condition' : 'Condition'} value={post.condition} />
      <Meta label={post.intent === 'buy' ? 'Meetup' : 'Pickup'} value={post.pickupLocation} />
      <Meta label="Availability" value={post.availability} />
    </>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles_saleDetail.metaRow}>
      <Text style={styles_saleDetail.metaLabel}>{label}</Text>
      <Text style={styles_saleDetail.metaValue}>{value}</Text>
    </View>
  );
}

const styles_saleDetail = StyleSheet.create({
  priceRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: 28, fontWeight: '800', color: colors.coral },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6 },
  statusOn: { backgroundColor: colors.greenBg },
  statusOff: { backgroundColor: '#F3F2EF' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontWeight: '700' },
  posted: { marginTop: 8, color: colors.textSecondary },
  section: { marginTop: 22, marginBottom: 8, fontSize: 18, fontWeight: '800', color: colors.text },
  description: { color: '#3E4860', fontSize: 16, lineHeight: 23 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  metaLabel: { color: colors.textSecondary, fontSize: 15 },
  metaValue: { color: colors.text, fontWeight: '600', fontSize: 15, flex: 1, textAlign: 'right' },
});

// community/activity-detail.tsx
export function ActivityDetail({
  post,
  members,
  going,
  hosting,
  busy,
  onJoin,
  onLeave,
}: {
  post: ActivityPost;
  members: { uid: string; photoURL: string | null; displayName: string }[];
  going: boolean;
  hosting: boolean;
  busy: boolean;
  onJoin: () => void;
  onLeave: () => void;
}) {
  const count = members.length > 0 ? members.length : post.joinedCount;
  const spots = Math.max(0, post.capacity - count);
  const shown = members.slice(0, 5);
  const extra = Math.max(0, count - shown.length);
  const progress = post.capacity > 0 ? Math.min(1, count / post.capacity) : 0;
  const full = !going && count >= post.capacity;
  return (
    <>
      <View style={styles_activityDetail.infoRow}>
        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
        <Text style={styles_activityDetail.infoText}>{formatEventWhen(post.startsAt, post.endsAt)}</Text>
      </View>
      <View style={styles_activityDetail.infoRow}>
        <Ionicons name="location-outline" size={18} color={colors.textSecondary} />
        <View>
          <Text style={styles_activityDetail.infoText}>{post.venue}</Text>
          <Text style={styles_activityDetail.infoSub}>{post.venueArea}</Text>
        </View>
      </View>
      <View style={styles_activityDetail.infoRow}>
        <Ionicons name="people-outline" size={18} color={colors.textSecondary} />
        <Text style={styles_activityDetail.infoText}>{post.audienceNote}</Text>
      </View>
      <View style={styles_activityDetail.capacity}>
        <View style={styles_activityDetail.capacityTop}>
          <Text style={styles_activityDetail.joined}>
            {count}/{post.capacity} joined
          </Text>
          <Text style={styles_activityDetail.spots}>{spots} spots left</Text>
        </View>
        {shown.length ? (
          <View style={styles_activityDetail.avatars}>
            {shown.map((member, index) => (
              <Avatar
                key={member.uid}
                uri={member.photoURL}
                name={member.displayName}
                size={32}
                style={{ marginLeft: index === 0 ? 0 : -8, borderWidth: 2, borderColor: colors.white }}
              />
            ))}
            {extra > 0 ? (
              <View style={styles_activityDetail.extra}>
                <Text style={styles_activityDetail.extraText}>+{extra}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={styles_activityDetail.track}>
          <View style={[styles_activityDetail.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
      {hosting ? (
        <View style={styles_activityDetail.hostNote}>
          <Text style={styles_activityDetail.hostText}>You’re hosting this activity</Text>
        </View>
      ) : going ? (
        <Pressable style={styles_activityDetail.going} disabled={busy} onPress={onLeave}>
          <Text style={styles_activityDetail.goingText}>{busy ? 'Updating…' : 'You’re going · tap to leave'}</Text>
        </Pressable>
      ) : (
        <PrimaryButton title={full ? 'This activity is full' : busy ? 'Joining…' : 'Join Activity'} disabled={busy || full} onPress={onJoin} />
      )}
    </>
  );
}

const styles_activityDetail = StyleSheet.create({
  infoRow: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'flex-start' },
  infoText: { color: colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  infoSub: { color: colors.textSecondary, marginTop: 2 },
  capacity: { marginTop: 18, borderWidth: 1, borderColor: '#F0EEEA', borderRadius: 16, padding: 14 },
  capacityTop: { flexDirection: 'row', justifyContent: 'space-between' },
  joined: { fontWeight: '800', color: colors.text, fontSize: 16 },
  spots: { color: colors.textSecondary },
  avatars: { flexDirection: 'row', marginTop: 12, alignItems: 'center' },
  extra: {
    marginLeft: 8,
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  extraText: { fontWeight: '700', color: colors.textSecondary, fontSize: 12 },
  track: { marginTop: 12, height: 8, borderRadius: 99, backgroundColor: '#F3E7E1', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.coral },
  hostNote: { marginTop: 16, backgroundColor: colors.coralSoft, borderRadius: 16, padding: 14, alignItems: 'center' },
  hostText: { color: colors.coralDark, fontWeight: '700' },
  going: { marginTop: 16, borderRadius: 28, borderWidth: 1.5, borderColor: colors.coral, paddingVertical: 14, alignItems: 'center' },
  goingText: { color: colors.coral, fontWeight: '700' },
});

// selling/sale-form-screen.tsx
async function storedImages(uris: string[], uid: string) {
  const uploaded: string[] = [];
  for (const uri of uris) {
    if (/^(https?:|data:)/.test(uri)) uploaded.push(uri);
    else uploaded.push(await repo.uploadImage(uri, `posts/${uid}/${Date.now()}-${uploaded.length}.jpg`));
  }
  return uploaded;
}

export function SaleForm() {
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = oneParam(params.postId);
  const hydrated = useRef(false);
  const [intent, setIntent] = useState<SaleIntent>('sell');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState('Used — good');
  const [pickup, setPickup] = useState('Camp Humphreys');
  const [availability, setAvailability] = useState('This week');
  const [leavingSoon, setLeavingSoon] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!postId) return;
    return repo.subscribePost(postId, (post) => {
      if (hydrated.current || !post || post.type !== 'sale') return;
      if (user && post.authorId !== user.uid) {
        setError('You can only edit your own posts.');
        hydrated.current = true;
        return;
      }
      hydrated.current = true;
      setIntent(post.intent);
      setTitle(post.title);
      setPrice(String(post.price));
      setCurrency(post.currency ?? 'USD');
      setDescription(post.description);
      setCondition(post.condition);
      setPickup(post.pickupLocation);
      setAvailability(post.availability);
      setLeavingSoon(post.leavingSoon);
      setImages(post.imageUrls);
    });
  }, [postId, user]);

  async function save() {
    if (!user?.areaId) return;
    const amount = Number(price.replace(currency === 'KRW' ? /[^0-9]/g : /[^0-9.]/g, ''));
    if (!title.trim()) return setError('Add a title.');
    if (!description.trim()) return setError('Add a short description.');
    if (!Number.isFinite(amount) || amount < 0) {
      return setError(currency === 'KRW' ? 'Enter a price in won, or 0 if it is free.' : 'Enter a price, or 0 if it is free.');
    }
    if (!images.length) return setError('Add at least one photo.');
    setBusy(true);
    setError('');
    try {
      const imageUrls = await storedImages(images, user.uid);
      const payload: Omit<SalePost, 'id' | 'createdAt'> = {
        type: 'sale',
        intent,
        title: title.trim(),
        description: description.trim(),
        imageUrls,
        authorId: user.uid,
        areaId: user.areaId,
        price: currency === 'KRW' ? Math.round(amount) : amount,
        currency,
        condition,
        pickupLocation: pickup.trim() || 'Camp Humphreys',
        availability,
        status: 'available',
        leavingSoon,
      };
      if (postId) {
        const existing = await new Promise<SalePost | null>((resolve) => {
          const unsub = repo.subscribePost(postId, (post) => {
            unsub();
            resolve(post?.type === 'sale' ? post : null);
          });
        });
        await repo.updatePost(postId, { ...payload, status: existing?.status ?? 'available' });
      } else {
        await repo.createPost(payload);
      }
      router.back();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles_saleFormScreen.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={postId ? 'Edit listing' : 'New listing'} />
      <ScrollView contentContainerStyle={styles_saleFormScreen.content} keyboardShouldPersistTaps="handled">
        <PhotoPicker uris={images} onChange={setImages} />
        <Text style={styles_saleFormScreen.label}>This post is</Text>
        <View style={styles_saleFormScreen.segment}>
          {(['sell', 'buy'] as const).map((item) => (
            <Pressable key={item} onPress={() => setIntent(item)} style={[styles_saleFormScreen.segmentBtn, intent === item && styles_saleFormScreen.segmentOn]}>
              <Text style={[styles_saleFormScreen.segmentText, intent === item && styles_saleFormScreen.segmentTextOn]}>{item === 'sell' ? 'For sale' : 'Wanted'}</Text>
            </Pressable>
          ))}
        </View>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="27-inch monitor" />
        <Text style={styles_saleFormScreen.label}>{intent === 'buy' ? 'Budget' : 'Price'}</Text>
        <View style={styles_saleFormScreen.segment}>
          {(['USD', 'KRW'] as const).map((item) => (
            <Pressable key={item} onPress={() => setCurrency(item)} style={[styles_saleFormScreen.segmentBtn, currency === item && styles_saleFormScreen.segmentOn]}>
              <Text style={[styles_saleFormScreen.segmentText, currency === item && styles_saleFormScreen.segmentTextOn]}>
                {item === 'USD' ? 'US dollar' : 'Korean won'}
              </Text>
            </Pressable>
          ))}
        </View>
        <Field
          label={currency === 'KRW' ? 'Amount (₩)' : 'Amount ($)'}
          value={price}
          onChangeText={setPrice}
          keyboardType={currency === 'KRW' ? 'number-pad' : 'decimal-pad'}
          placeholder={currency === 'KRW' ? '50000' : '80'}
        />
        <Field label="Description" value={description} onChangeText={setDescription} multiline placeholder="Condition, what’s included, why you’re selling." />
        <Text style={styles_saleFormScreen.label}>{intent === 'buy' ? 'Preferred condition' : 'Condition'}</Text>
        <ChoiceRow options={CONDITIONS} value={condition} onChange={setCondition} />
        <View style={{ height: 14 }} />
        <Field label={intent === 'buy' ? 'Meetup' : 'Pickup'} value={pickup} onChangeText={setPickup} placeholder="Camp Humphreys" />
        <Text style={styles_saleFormScreen.label}>Availability</Text>
        <ChoiceRow options={AVAILABILITY} value={availability} onChange={setAvailability} />
        <View style={styles_saleFormScreen.switchRow}>
          <Text style={styles_saleFormScreen.switchLabel}>Leaving soon</Text>
          <Switch value={leavingSoon} onValueChange={setLeavingSoon} trackColor={{ true: colors.coral, false: '#DDD' }} />
        </View>
        {error ? <ErrorText>{error}</ErrorText> : null}
        <PrimaryButton title={busy ? 'Posting…' : postId ? 'Save changes' : 'Post listing'} disabled={busy} onPress={() => void save()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles_saleFormScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
  segment: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 14, padding: 4, marginBottom: 16 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12 },
  segmentOn: { backgroundColor: colors.white },
  segmentText: { fontWeight: '700', color: colors.textSecondary },
  segmentTextOn: { color: colors.text },
  switchRow: { marginTop: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontWeight: '700', color: colors.text },
});

// selling/my-posts-screen.tsx
export function MyPostsScreen() {
  return (
    <RequireReadyUser>
      <MyPostsBody />
    </RequireReadyUser>
  );
}

function MyPostsBody() {
  const { user } = useSession();
  const router = useRouter();
  const { posts, loading } = useUserPosts(user?.uid ?? null);
  const saved = useSavedIds(user?.uid ?? null);
  const sales = posts.filter((post) => post.type === 'sale');
  const activities = posts.filter((post) => post.type === 'activity');

  return (
    <View style={styles_myPostsScreen.screen}>
      <ScreenHeader title="My Posts" />
      <ScrollView contentContainerStyle={{ paddingTop: 12, paddingBottom: 32 }}>
        {loading ? null : null}
        <Text style={styles_myPostsScreen.section}>Listings</Text>
        {sales.length === 0 ? <EmptyState title="No listings yet" body="Sell something, or post what you’re hoping to buy." /> : null}
        {sales.map((post) => (
          <Managed key={post.id} post={post} saved={saved.has(post.id)} />
        ))}
        <Text style={styles_myPostsScreen.section}>Activities you host</Text>
        {activities.length === 0 ? <EmptyState title="No activities yet" body="Host a pickup game or a trip and people can join." /> : null}
        {activities.map((post) => (
          <Managed key={post.id} post={post} saved={saved.has(post.id)} />
        ))}
      </ScrollView>
    </View>
  );
}

function Managed({ post, saved }: { post: Post; saved: boolean }) {
  const { user } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  function edit() {
    router.push({
      pathname: post.type === 'sale' ? '/create/sale' : '/create/activity',
      params: { postId: post.id },
    });
  }

  function remove() {
    Alert.alert('Delete post?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void repo.deletePost(post.id, user!.uid).catch((error) => Alert.alert('Delete', friendlyError(error)));
        },
      },
    ]);
  }

  async function toggleSold() {
    if (post.type !== 'sale') return;
    setBusy(true);
    try {
      await repo.updatePost(post.id, { status: post.status === 'sold' ? 'available' : 'sold' });
    } catch (error) {
      Alert.alert('Update', friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ marginBottom: 8 }}>
      <PostCard
        post={post}
        saved={saved}
        onPress={() => router.push(`/home/post/${post.id}`)}
        onToggleSave={() => void repo.toggleSave(user.uid, post.id)}
      />
      <View style={styles_myPostsScreen.actions}>
        <Pressable onPress={edit}>
          <Text style={styles_myPostsScreen.action}>Edit</Text>
        </Pressable>
        {post.type === 'sale' ? (
          <Pressable onPress={() => void toggleSold()} disabled={busy}>
            <Text style={styles_myPostsScreen.action}>{(post as SalePost).status === 'sold' ? 'Mark available' : 'Mark sold'}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={remove}>
          <Text style={[styles_myPostsScreen.action, { color: colors.danger }]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles_myPostsScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  section: { marginHorizontal: 20, marginBottom: 10, marginTop: 8, fontSize: 18, fontWeight: '800', color: colors.text },
  actions: { flexDirection: 'row', gap: 16, marginHorizontal: 28, marginTop: -4, marginBottom: 8 },
  action: { color: colors.coral, fontWeight: '700' },
});

// community/activity-form-screen.tsx
const saturday = upcoming(6, 17);
const saturdayEnd = upcoming(6, 19);


export function ActivityForm() {
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string }>();
  const postId = params.postId ? (Array.isArray(params.postId) ? params.postId[0] : params.postId) : undefined;
  const hydrated = useRef(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(toDateInput(saturday));
  const [start, setStart] = useState(toTimeInput(saturday));
  const [end, setEnd] = useState(toTimeInput(saturdayEnd));
  const [venue, setVenue] = useState('');
  const [venueArea, setVenueArea] = useState('Camp Humphreys, Pyeongtaek');
  const [audience, setAudience] = useState('Come solo · all skill levels welcome');
  const [capacity, setCapacity] = useState('10');
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!postId) return;
    return repo.subscribePost(postId, (post) => {
      if (hydrated.current || !post || post.type !== 'activity') return;
      if (user && post.authorId !== user.uid) {
        setError('You can only edit your own posts.');
        hydrated.current = true;
        return;
      }
      hydrated.current = true;
      setTitle(post.title);
      setDescription(post.description);
      setDate(toDateInput(post.startsAt));
      setStart(toTimeInput(post.startsAt));
      setEnd(post.endsAt ? toTimeInput(post.endsAt) : '');
      setVenue(post.venue);
      setVenueArea(post.venueArea);
      setAudience(post.audienceNote);
      setCapacity(String(post.capacity));
      setImages(post.imageUrls);
    });
  }, [postId, user]);

  function applyQuick(day: number, startHour: number, endHour: number) {
    const starts = upcoming(day, startHour);
    setDate(toDateInput(starts));
    setStart(toTimeInput(starts));
    setEnd(toTimeInput(upcoming(day, endHour)));
  }

  async function save() {
    if (!user?.areaId) return;
    const startsAt = combineDateTime(date, start);
    const endsAt = end.trim() ? combineDateTime(date, end) : null;
    const spots = Number(capacity);
    if (!title.trim()) return setError('Add a title.');
    if (!description.trim()) return setError('Add a few details.');
    if (!venue.trim()) return setError('Add a location.');
    if (!startsAt) return setError('Use a date like 2026-11-07 and a time like 17:00.');
    if (end.trim() && !endsAt) return setError('End time should look like 19:00.');
    if (endsAt && endsAt <= startsAt) return setError('End time has to be after the start.');
    if (!Number.isFinite(spots) || spots < 1) return setError('Add how many people can join.');
    if (!images.length) return setError('Add a photo.');
    setBusy(true);
    setError('');
    try {
      const imageUrls = await storedImages(images, user.uid);
      const payload: Omit<ActivityPost, 'id' | 'createdAt' | 'joinedCount'> = {
        type: 'activity',
        title: title.trim(),
        description: description.trim(),
        imageUrls,
        authorId: user.uid,
        areaId: user.areaId,
        startsAt,
        endsAt,
        venue: venue.trim(),
        venueArea: venueArea.trim() || 'Camp Humphreys, Pyeongtaek',
        audienceNote: audience.trim(),
        capacity: Math.round(spots),
      };
      if (postId) await repo.updatePost(postId, payload);
      else await repo.createPost({ ...payload, joinedCount: 0 });
      router.back();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles_activityFormScreen.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={postId ? 'Edit activity' : 'New activity'} />
      <ScrollView contentContainerStyle={styles_activityFormScreen.content} keyboardShouldPersistTaps="handled">
        <PhotoPicker uris={images} onChange={setImages} />
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="Saturday Soccer" />
        <Text style={styles_activityFormScreen.label}>Quick time</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
          <Pressable style={styles_activityFormScreen.quick} onPress={() => applyQuick(6, 17, 19)}>
            <Text style={styles_activityFormScreen.quickText}>Saturday 5–7 PM</Text>
          </Pressable>
          <Pressable style={styles_activityFormScreen.quick} onPress={() => applyQuick(0, 11, 15)}>
            <Text style={styles_activityFormScreen.quickText}>Sunday 11 AM</Text>
          </Pressable>
        </ScrollView>
        <Field label="Date" value={date} onChangeText={setDate} autoCapitalize="none" placeholder="YYYY-MM-DD" />
        <Field label="Start" value={start} onChangeText={setStart} autoCapitalize="none" placeholder="17:00" />
        <Field label="End (optional)" value={end} onChangeText={setEnd} autoCapitalize="none" placeholder="19:00" />
        <Field label="Location" value={venue} onChangeText={setVenue} placeholder="Humphreys Sports Field" />
        <Field label="Area" value={venueArea} onChangeText={setVenueArea} placeholder="Camp Humphreys, Pyeongtaek" />
        <Field label="Who can come" value={audience} onChangeText={setAudience} placeholder="Come solo · all skill levels welcome" />
        <Field label="Spots" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" placeholder="10" />
        <Field label="Details" value={description} onChangeText={setDescription} multiline placeholder="What should people know before they join?" />
        {error ? <ErrorText>{error}</ErrorText> : null}
        <PrimaryButton title={busy ? 'Posting…' : postId ? 'Save changes' : 'Post activity'} disabled={busy} onPress={() => void save()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles_activityFormScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 },
  quick: { backgroundColor: colors.coralSoft, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  quickText: { color: colors.coralDark, fontWeight: '700' },
});

// community/my-activities-screen.tsx
export function MyActivitiesScreen() {
  return (
    <RequireReadyUser>
      <Body />
    </RequireReadyUser>
  );
}

function Body() {
  const { user } = useSession();
  const router = useRouter();
  const joined = useJoinedIds(user?.uid ?? null);
  const saved = useSavedIds(user?.uid ?? null);
  const { posts, loading } = useAreaPosts(user?.areaId ?? null);
  const activities = posts.filter((post) => post.type === 'activity' && joined.has(post.id));

  return (
    <View style={styles_myActivitiesScreen.screen}>
      <ScreenHeader title="My Activities" />
      {loading ? (
        <ActivityIndicator color={colors.coral} style={{ marginTop: 24 }} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: 12, paddingBottom: 32 }}>
          <Text style={styles_myActivitiesScreen.lead}>Activities you’ve joined.</Text>
          {activities.length === 0 ? (
            <EmptyState title="No activities yet" body="Join a pickup game or a trip from the home feed." />
          ) : null}
          {activities.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              saved={saved.has(post.id)}
              onPress={() => router.push(`/home/post/${post.id}`)}
              onToggleSave={() => user && void repo.toggleSave(user.uid, post.id)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles_myActivitiesScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  lead: { marginHorizontal: 20, marginBottom: 12, color: colors.textSecondary },
});
