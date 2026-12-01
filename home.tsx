/**
 * Landing page, saved posts, and the screen opened from a post.
 * One of the three app parts prepared for GitHub: login, home, and posts.
 */
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, Alert, NativeScrollEvent, NativeSyntheticEvent, ScrollView, Share, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, EmptyState, BootScreen, PrimaryButton, ScreenHeader } from '@/components/ui';
import { AREAS, areaById } from '@/src/areas';
import { repo } from '@/src/data';
import { useAreaPosts, useSavedIds, useJoinedIds, useMembers, usePost, useUser } from '@/src/hooks';
import { useSession } from '@/src/session';
import { colors, shadow } from '@/src/theme';
import { friendlyError } from '@/src/errors';
import { firstName, formatAgo, oneParam } from '@/src/format';
import { openSignal } from '@/src/signal';
import { ActivityDetail, FilterChips, PostCard, SaleDetail } from '@/src/parts/posts';

// home/home-screen.tsx
export function HomeScreen() {
  const { user, updateUser } = useSession();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const area = areaById(user?.areaId);
  const { posts, loading } = useAreaPosts(user?.areaId ?? null);
  const saved = useSavedIds(user?.uid ?? null);
  const [filter, setFilter] = useState<'all' | 'sale' | 'activity'>('all');
  const [query, setQuery] = useState('');
  const [areaOpen, setAreaOpen] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (filter !== 'all' && post.type !== filter) return false;
      if (!needle) return true;
      const venue = post.type === 'activity' ? post.venue : post.pickupLocation;
      return `${post.title} ${post.description} ${venue}`.toLowerCase().includes(needle);
    });
  }, [posts, filter, query]);

  async function toggleSave(postId: string) {
    if (!user) return;
    await repo.toggleSave(user.uid, postId);
  }

  return (
    <View style={[styles_homeScreen.screen, { paddingTop: insets.top }]}>
      <View style={styles_homeScreen.header}>
        <View style={{ flex: 1 }}>
          <Pressable style={styles_homeScreen.areaBtn} onPress={() => setAreaOpen(true)}>
            <Text style={styles_homeScreen.areaName}>{area.shortName}</Text>
            <Ionicons name="chevron-down" size={18} color={colors.text} />
          </Pressable>
          <View style={styles_homeScreen.locRow}>
            <Ionicons name="location" size={14} color={colors.coral} />
            <Text style={styles_homeScreen.locText}>{area.label}</Text>
          </View>
        </View>
        <Pressable accessibilityLabel="Your profile" onPress={() => router.push('/profile')}>
          <Avatar uri={user?.photoURL} name={user?.displayName} size={40} />
        </Pressable>
      </View>
      <View style={styles_homeScreen.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search nearby"
          placeholderTextColor={colors.textMuted}
          style={styles_homeScreen.searchInput}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <FilterChips value={filter} onChange={setFilter} />
      {loading ? (
        <ActivityIndicator color={colors.coral} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 110 }}
          ListEmptyComponent={
            <EmptyState
              title="Nothing nearby yet"
              body={query ? 'Try a different search.' : 'Be the first to post a listing or an activity.'}
            />
          }
          renderItem={({ item }) => (
            <PostCard
              post={item}
              saved={saved.has(item.id)}
              onPress={() => router.push(`/home/post/${item.id}`)}
              onToggleSave={() => void toggleSave(item.id)}
            />
          )}
        />
      )}
      <Pressable accessibilityLabel="Create a post" style={styles_homeScreen.fab} onPress={() => router.push('/create')}>
        <Ionicons name="add" size={32} color={colors.white} />
      </Pressable>
      <Modal visible={areaOpen} transparent animationType="fade" onRequestClose={() => setAreaOpen(false)}>
        <Pressable style={styles_homeScreen.backdrop} onPress={() => setAreaOpen(false)}>
          <Pressable style={styles_homeScreen.sheet} onPress={() => {}}>
            <Text style={styles_homeScreen.sheetTitle}>Your area</Text>
            {AREAS.map((item) => (
              <Pressable
                key={item.id}
                disabled={!item.available}
                style={styles_homeScreen.sheetRow}
                onPress={() => {
                  void updateUser({ areaId: item.id });
                  setAreaOpen(false);
                }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles_homeScreen.sheetName}>{item.label}</Text>
                  <Text style={styles_homeScreen.sheetDetail}>{item.detail}</Text>
                </View>
                {item.id === user?.areaId ? <Ionicons name="checkmark" size={20} color={colors.coral} /> : null}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles_homeScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 12 },
  areaBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  areaName: { fontSize: 32, fontWeight: '800', color: colors.text },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  locText: { color: colors.textSecondary, fontWeight: '600' },
  search: {
    marginHorizontal: 16,
    marginBottom: 14,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.search,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.coral,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(27,39,68,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 8 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  sheetName: { fontSize: 16, fontWeight: '700', color: colors.text },
  sheetDetail: { color: colors.textSecondary, marginTop: 2 },
});

// home/saved-screen.tsx
export function SavedScreen() {
  const { user } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const saved = useSavedIds(user?.uid ?? null);
  const { posts, loading } = useAreaPosts(user?.areaId ?? null);
  const items = posts.filter((post) => saved.has(post.id));

  return (
    <View style={[styles_savedScreen.screen, { paddingTop: insets.top + 12 }]}>
      <Text style={styles_savedScreen.title}>Saved</Text>
      {loading ? (
        <ActivityIndicator color={colors.coral} style={{ marginTop: 24 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 32 }}
          ListEmptyComponent={<EmptyState title="Nothing saved" body="Tap the bookmark on a listing or activity to keep it here." />}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              saved
              onPress={() => router.push(`/home/post/${item.id}`)}
              onToggleSave={() => user && void repo.toggleSave(user.uid, item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles_savedScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 32, fontWeight: '800', color: colors.text, paddingHorizontal: 20 },
});

// home/post-screen.tsx
export function PostScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = oneParam(params.id) ?? null;
  const router = useRouter();
  const { user } = useSession();
  const post = usePost(id);
  const author = useUser(post?.authorId ?? null);
  const members = useMembers(post?.type === 'activity' ? post.id : null);
  const saved = useSavedIds(user?.uid ?? null);
  const joined = useJoinedIds(user?.uid ?? null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [width, setWidth] = useState(0);

  if (!user) return null;
  if (post === undefined || (post && author === undefined)) return <BootScreen />;
  if (!post) return <EmptyState title="Post unavailable" body="This listing was removed." />;

  const mine = post.authorId === user.uid;
  const frameWidth = width || 390;
  const isSaved = saved.has(post.id);

  async function toggleSave() {
    try {
      await repo.toggleSave(user!.uid, post!.id);
    } catch (error) {
      Alert.alert('Save', friendlyError(error));
    }
  }

  async function remove() {
    Alert.alert('Delete post?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void repo
            .deletePost(post!.id, user!.uid)
            .then(() => router.back())
            .catch((error) => Alert.alert('Delete', friendlyError(error)));
        },
      },
    ]);
  }

  const actions = [
    { label: isSaved ? 'Unsave' : 'Save', onPress: () => void toggleSave() },
    {
      label: 'Share',
      onPress: () => void Share.share({ message: `${post.title} on Humphreys` }),
    },
    ...(mine && post.type === 'sale'
      ? [
          {
            label: post.status === 'sold' ? 'Mark available' : 'Mark sold',
            onPress: () =>
              void repo.updatePost(post.id, { status: post.status === 'sold' ? 'available' : 'sold' }).catch((error) =>
                Alert.alert('Update', friendlyError(error)),
              ),
          },
        ]
      : []),
    ...(mine
      ? [
          {
            label: 'Edit',
            onPress: () =>
              router.push({
                pathname: post.type === 'sale' ? '/create/sale' : '/create/activity',
                params: { postId: post.id },
              }),
          },
          { label: 'Delete', destructive: true, onPress: remove },
        ]
      : []),
  ];

  return (
    <View style={styles_postScreen.screen}>
      <ScreenHeader
        title={post.type === 'sale' ? 'Item details' : ''}
        right={
          <>
            <Pressable accessibilityLabel={isSaved ? 'Unsave' : 'Save'} onPress={() => void toggleSave()}>
              <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={colors.text} />
            </Pressable>
            <Pressable accessibilityLabel="More" onPress={() => setMenu(true)}>
              <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
            </Pressable>
          </>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
              if (!frameWidth) return;
              setPhotoIndex(Math.round(event.nativeEvent.contentOffset.x / frameWidth));
            }}
            scrollEventThrottle={16}>
            {(post.imageUrls.length ? post.imageUrls : ['']).map((uri, index) =>
              uri ? (
                <Image key={`${uri}-${index}`} source={{ uri }} style={{ width: frameWidth, height: 250 }} />
              ) : (
                <View key="empty" style={[styles_postScreen.photoEmpty, { width: frameWidth }]}>
                  <Ionicons name="image-outline" size={32} color={colors.textMuted} />
                </View>
              ),
            )}
          </ScrollView>
          {post.imageUrls.length > 1 ? (
            <View style={styles_postScreen.dots}>
              {post.imageUrls.map((uri, index) => (
                <View key={uri + index} style={[styles_postScreen.dot, index === photoIndex && styles_postScreen.dotOn]} />
              ))}
            </View>
          ) : null}
        </View>
        <View style={styles_postScreen.body}>
          {post.type === 'activity' ? <Text style={styles_postScreen.activityLabel}>ACTIVITY</Text> : null}
          <Text style={styles_postScreen.title}>{post.title}</Text>
          {post.type === 'sale' ? <SaleDetail post={post} /> : null}
          {post.type === 'sale' && author ? (
            <AuthorRow name={author.displayName} photoURL={author.photoURL} role="Seller" onPress={() => router.push(`/home/users/${author.uid}`)} />
          ) : null}
          {post.type === 'activity' ? (
            <ActivityDetail
              post={post}
              members={members}
              going={joined.has(post.id)}
              hosting={mine}
              busy={busy}
              onJoin={() => {
                setBusy(true);
                void repo
                  .joinActivity(post.id, user.uid)
                  .catch((error) => Alert.alert('Join', friendlyError(error)))
                  .finally(() => setBusy(false));
              }}
              onLeave={() => {
                setBusy(true);
                void repo
                  .leaveActivity(post.id, user.uid)
                  .catch((error) => Alert.alert('Leave', friendlyError(error)))
                  .finally(() => setBusy(false));
              }}
            />
          ) : null}
          <ContactButton
            mine={mine}
            handle={author?.signalHandle}
            label={
              post.type === 'sale'
                ? 'Contact on Signal'
                : 'Contact organizer on Signal'
            }
            note={
              author?.signalHandle
                ? post.type === 'sale'
                  ? `Arrange payment and pickup with ${firstName(author.displayName)} on Signal.`
                  : `Make a plan with ${firstName(author.displayName)} on Signal.`
                : mine
                  ? 'Add your Signal username so people can reach you.'
                  : 'This person has not added Signal yet.'
            }
            filled={post.type === 'sale'}
            onPress={() => {
              if (!author?.signalHandle) {
                if (mine) router.push('/signal');
                else Alert.alert('No Signal yet', 'This person has not added a Signal contact.');
                return;
              }
              void openSignal(author.signalHandle).catch((error) => Alert.alert('Signal', friendlyError(error)));
            }}
          />
          {post.type === 'activity' ? (
            <>
              <Text style={styles_postScreen.section}>Details</Text>
              <Text style={styles_postScreen.description}>{post.description}</Text>
              <Text style={styles_postScreen.posted}>Posted {formatAgo(post.createdAt)}</Text>
              {author ? (
                <AuthorRow
                  name={author.displayName}
                  photoURL={author.photoURL}
                  role="Organizer"
                  onPress={() => router.push(`/home/users/${author.uid}`)}
                />
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
      <Modal visible={menu} transparent animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={styles_postScreen.backdrop} onPress={() => setMenu(false)}>
          <View style={styles_postScreen.sheet}>
            {actions.map((action) => (
              <Pressable
                key={action.label}
                style={styles_postScreen.sheetBtn}
                onPress={() => {
                  setMenu(false);
                  action.onPress();
                }}>
                <Text style={[styles_postScreen.sheetText, action.destructive && { color: colors.danger }]}>{action.label}</Text>
              </Pressable>
            ))}
            <Pressable style={styles_postScreen.sheetBtn} onPress={() => setMenu(false)}>
              <Text style={styles_postScreen.sheetText}>Cancel</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function AuthorRow({
  name,
  photoURL,
  role,
  onPress,
}: {
  name: string;
  photoURL: string | null;
  role: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles_postScreen.person} onPress={onPress}>
      <Avatar uri={photoURL} name={name} size={46} />
      <View style={{ flex: 1 }}>
        <Text style={styles_postScreen.personName}>{name}</Text>
        <Text style={styles_postScreen.personMeta}>{role}</Text>
      </View>
      <Text style={styles_postScreen.viewProfile}>View profile</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

function ContactButton({
  label,
  note,
  filled,
  onPress,
  mine,
  handle,
}: {
  label: string;
  note: string;
  filled: boolean;
  onPress: () => void;
  mine: boolean;
  handle?: string | null;
}) {
  const missing = !handle;
  const text = missing && mine ? 'Add Signal contact' : missing ? 'Signal not added' : label;
  if (!filled) {
    return (
      <View>
        <Pressable style={styles_postScreen.signalLink} onPress={onPress}>
          <Ionicons name="chatbubble-ellipses" size={18} color={missing && !mine ? colors.textMuted : colors.blue} />
          <Text style={[styles_postScreen.signalLinkText, missing && !mine && { color: colors.textMuted }]}>{text}</Text>
        </Pressable>
        <Text style={styles_postScreen.note}>{note}</Text>
      </View>
    );
  }
  return (
    <View style={{ marginTop: 8 }}>
      <PrimaryButton title={text} icon="chatbubble-ellipses" onPress={onPress} disabled={missing && !mine} />
      <Text style={styles_postScreen.note}>{note}</Text>
    </View>
  );
}

const styles_postScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  photoEmpty: { height: 250, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)' },
  dotOn: { backgroundColor: colors.white, width: 16 },
  body: { padding: 20 },
  activityLabel: { color: colors.coral, fontWeight: '800', letterSpacing: 0.6, marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  posted: { marginTop: 8, color: colors.textSecondary },
  section: { marginTop: 22, marginBottom: 8, fontSize: 18, fontWeight: '800', color: colors.text },
  description: { color: '#3E4860', fontSize: 16, lineHeight: 23 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, paddingVertical: 8 },
  personName: { fontSize: 16, fontWeight: '700', color: colors.text },
  personMeta: { color: colors.textSecondary, marginTop: 2 },
  viewProfile: { color: colors.textSecondary, fontWeight: '600' },
  signalLink: { marginTop: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  signalLinkText: { color: colors.blue, fontWeight: '700', fontSize: 16 },
  note: { marginTop: 10, textAlign: 'center', color: colors.textSecondary, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(27,39,68,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 12, paddingBottom: 28 },
  sheetBtn: { paddingVertical: 14, alignItems: 'center' },
  sheetText: { fontSize: 16, fontWeight: '700', color: colors.text },
});

// home/create-chooser-screen.tsx
export function CreateChooser() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles_createChooserScreen.screen}>
      <ScreenHeader title="New post" />
      <View style={[styles_createChooserScreen.content, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles_createChooserScreen.lead}>What do you want to post?</Text>
        <Pressable style={styles_createChooserScreen.card} onPress={() => router.push('/create/sale')}>
          <View style={styles_createChooserScreen.icon}>
            <Ionicons name="pricetag-outline" size={22} color={colors.coral} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles_createChooserScreen.cardTitle}>Sell or request an item</Text>
            <Text style={styles_createChooserScreen.cardBody}>Photo, price, condition, and where to pick it up.</Text>
          </View>
        </Pressable>
        <Pressable style={styles_createChooserScreen.card} onPress={() => router.push('/create/activity')}>
          <View style={styles_createChooserScreen.icon}>
            <Ionicons name="people-outline" size={22} color={colors.coral} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles_createChooserScreen.cardTitle}>Host an activity</Text>
            <Text style={styles_createChooserScreen.cardBody}>Soccer, a Hongdae trip, or anything people can join.</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles_createChooserScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12 },
  lead: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 8 },
  card: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F2F0EC',
    ...shadow,
  },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.coralSoft, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardBody: { marginTop: 4, color: colors.textSecondary, lineHeight: 20 },
});
