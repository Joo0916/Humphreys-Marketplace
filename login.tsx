/**
 * Log-in, sign-up, area choice, profile, and settings.
 * One of the three app parts prepared for GitHub: login, home, and posts.
 */
import { Link, useRouter, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator, Alert, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorText, Field, PrimaryButton, ScreenHeader, Avatar, MenuCard, MenuRow, EmptyState, RequireReadyUser } from '@/components/ui';
import { friendlyError } from '@/src/errors';
import { useSession } from '@/src/session';
import { colors } from '@/src/theme';
import { Ionicons } from '@expo/vector-icons';
import { AREAS, areaById } from '@/src/areas';
import { repo } from '@/src/data';
import { useAreaPosts, useSavedIds, useUser } from '@/src/hooks';
import { openSignal, signalUrl } from '@/src/signal';
import { oneParam } from '@/src/format';
import { PhotoPicker } from '@/components/photos';
import { PostCard } from '@/src/parts/posts';

// auth/login-screen.tsx
export function LoginScreen() {
  const { signIn, demoMode } = useSession();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(nextEmail = email, nextPassword = password) {
    setBusy(true);
    setError('');
    try {
      await signIn(nextEmail, nextPassword);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles_loginScreen.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles_loginScreen.content, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={styles_loginScreen.mark}>
          <Text style={styles_loginScreen.markText}>H</Text>
        </View>
        <Text style={styles_loginScreen.title}>Humphreys</Text>
        <Text style={styles_loginScreen.subtitle}>Buy, sell, and make plans with people at Camp Humphreys.</Text>
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="you@mail.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
        {error ? <ErrorText>{error}</ErrorText> : null}
        <PrimaryButton title={busy ? 'Signing in…' : 'Sign in'} disabled={busy} onPress={() => void submit()} />
        <Pressable onPress={() => router.push('/signup')} style={styles_loginScreen.linkWrap}>
          <Text style={styles_loginScreen.link}>New here? Create an account</Text>
        </Pressable>
        {demoMode ? (
          <View style={styles_loginScreen.demo}>
            <Text style={styles_loginScreen.demoTitle}>Preview on this device</Text>
            <Text style={styles_loginScreen.demoBody}>alex@camp.app · demo1234</Text>
            <Pressable
              onPress={() => {
                setEmail('alex@camp.app');
                setPassword('demo1234');
                void submit('alex@camp.app', 'demo1234');
              }}>
              <Text style={styles_loginScreen.demoLink}>Continue with the demo account</Text>
            </Pressable>
          </View>
        ) : null}
        <Link href="/signup" style={styles_loginScreen.hidden} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles_loginScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 24 },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: colors.white, fontSize: 28, fontWeight: '800' },
  title: { marginTop: 18, fontSize: 34, fontWeight: '800', color: colors.text },
  subtitle: { marginTop: 8, marginBottom: 28, color: colors.textSecondary, fontSize: 16, lineHeight: 22 },
  linkWrap: { marginTop: 18, alignItems: 'center' },
  link: { color: colors.coral, fontWeight: '700' },
  demo: { marginTop: 28, padding: 16, borderRadius: 16, backgroundColor: colors.coralSoft },
  demoTitle: { fontWeight: '700', color: colors.text },
  demoBody: { marginTop: 4, color: colors.textSecondary },
  demoLink: { marginTop: 10, color: colors.coral, fontWeight: '700' },
  hidden: { display: 'none' },
});

// auth/signup-screen.tsx
export function SignUpScreen() {
  const { signUp } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await signUp(email, password, name);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles_signupScreen.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Create account" />
      <ScrollView contentContainerStyle={[styles_signupScreen.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Text style={styles_signupScreen.lead}>Your profile is how people at Humphreys reach you.</Text>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Alex Morgan" />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="you@mail.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
        {error ? <ErrorText>{error}</ErrorText> : null}
        <PrimaryButton title={busy ? 'Creating…' : 'Create account'} disabled={busy} onPress={() => void submit()} />
        <Pressable onPress={() => router.back()} style={styles_signupScreen.linkWrap}>
          <Text style={styles_signupScreen.link}>Already have an account? Sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles_signupScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: 24, paddingTop: 12 },
  lead: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, marginBottom: 22 },
  linkWrap: { marginTop: 18, alignItems: 'center' },
  link: { color: colors.coral, fontWeight: '700' },
});

// auth/area-screen.tsx
export function AreaScreen() {
  const { updateUser } = useSession();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('humphreys');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError('');
    try {
      await updateUser({ areaId: selected });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles_areaScreen.screen, { paddingTop: insets.top + 36, paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles_areaScreen.title}>Where are you?</Text>
      <Text style={styles_areaScreen.subtitle}>We’ll show listings and activities near your base.</Text>
      <View style={{ gap: 10, marginTop: 8 }}>
        {AREAS.map((area) => {
          const on = area.id === selected;
          return (
            <Pressable
              key={area.id}
              disabled={!area.available}
              onPress={() => setSelected(area.id)}
              style={[styles_areaScreen.card, on && styles_areaScreen.cardOn, !area.available && styles_areaScreen.cardOff]}>
              <Ionicons name="location" size={20} color={area.available ? colors.coral : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={styles_areaScreen.cardTitle}>{area.label}</Text>
                <Text style={styles_areaScreen.cardDetail}>{area.detail}</Text>
              </View>
              {on ? <Ionicons name="checkmark-circle" size={22} color={colors.coral} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <PrimaryButton title={busy ? 'Saving…' : 'Continue'} disabled={busy} onPress={() => void save()} />
    </View>
  );
}

const styles_areaScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20 },
  title: { fontSize: 32, fontWeight: '800', color: colors.text },
  subtitle: { marginTop: 8, marginBottom: 20, color: colors.textSecondary, fontSize: 16, lineHeight: 22 },
  card: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0EEEA',
  },
  cardOn: { borderColor: colors.coral },
  cardOff: { opacity: 0.55 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardDetail: { marginTop: 2, color: colors.textSecondary },
});

// profile/profile-screen.tsx
export function ProfileScreen() {
  const { user } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = areaById(user?.areaId);

  return (
    <ScrollView style={styles_profileScreen.screen} contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 32 }}>
      <Text style={styles_profileScreen.header}>Profile</Text>
      <View style={styles_profileScreen.hero}>
        <Avatar uri={user?.photoURL} name={user?.displayName} size={112} />
        <Text style={styles_profileScreen.name}>{user?.displayName}</Text>
        <View style={styles_profileScreen.loc}>
          <Ionicons name="location" size={14} color={colors.coral} />
          <Text style={styles_profileScreen.locText}>{area.label}</Text>
        </View>
        <Pressable style={styles_profileScreen.edit} onPress={() => router.push('/edit-profile')}>
          <Text style={styles_profileScreen.editText}>Edit profile</Text>
        </Pressable>
      </View>
      <View style={{ marginHorizontal: 16, marginTop: 8 }}>
        <MenuCard>
          <MenuRow icon="document-text-outline" title="My Posts" subtitle="View and manage your listings and activities" onPress={() => router.push('/my-posts')} />
          <MenuRow icon="calendar-outline" title="My Activities" subtitle="See activities you’ve joined" onPress={() => router.push('/my-activities')} />
          <MenuRow icon="chatbubble-ellipses-outline" title="Signal Contact" subtitle="Manage your contact link" onPress={() => router.push('/signal')} />
          <MenuRow icon="settings-outline" title="Settings" subtitle="Notifications and account" onPress={() => router.push('/settings')} last />
        </MenuCard>
      </View>
    </ScrollView>
  );
}

const styles_profileScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { textAlign: 'center', fontSize: 18, fontWeight: '700', color: colors.text },
  hero: { alignItems: 'center', paddingTop: 18 },
  name: { marginTop: 14, fontSize: 28, fontWeight: '800', color: colors.text },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  locText: { color: colors.textSecondary, fontWeight: '600' },
  edit: {
    marginTop: 16,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 8,
  },
  editText: { color: colors.coral, fontWeight: '700' },
});

// profile/public-profile-screen.tsx
export function PublicProfile() {
  const params = useLocalSearchParams<{ uid: string }>();
  const uid = oneParam(params.uid) ?? null;
  const profile = useUser(uid);
  const { user } = useSession();
  const router = useRouter();
  const { posts, loading } = useAreaPosts(profile?.areaId ?? user?.areaId ?? null);
  const saved = useSavedIds(user?.uid ?? null);
  const theirs = posts.filter((post) => post.authorId === uid);
  const sales = theirs.filter((post) => post.type === 'sale');
  const activities = theirs.filter((post) => post.type === 'activity');

  if (profile === undefined) {
    return (
      <View style={styles_publicProfileScreen.screen}>
        <ScreenHeader title="Profile" />
        <ActivityIndicator color={colors.coral} style={{ marginTop: 40 }} />
      </View>
    );
  }
  if (!profile) {
    return (
      <View style={styles_publicProfileScreen.screen}>
        <ScreenHeader title="Profile" />
        <EmptyState title="Profile unavailable" body="This account is no longer here." />
      </View>
    );
  }

  const area = areaById(profile.areaId);

  return (
    <View style={styles_publicProfileScreen.screen}>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles_publicProfileScreen.hero}>
          <Avatar uri={profile.photoURL} name={profile.displayName} size={96} />
          <Text style={styles_publicProfileScreen.name}>{profile.displayName}</Text>
          <View style={styles_publicProfileScreen.loc}>
            <Ionicons name="location" size={14} color={colors.coral} />
            <Text style={styles_publicProfileScreen.locText}>{profile.areaId ? area.label : 'Area not set'}</Text>
          </View>
          {profile.signalHandle ? (
            <Pressable style={styles_publicProfileScreen.signal} onPress={() => void openSignal(profile.signalHandle)}>
              <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.blue} />
              <Text style={styles_publicProfileScreen.signalText}>Contact on Signal</Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={styles_publicProfileScreen.section}>Listings</Text>
        {loading ? <ActivityIndicator color={colors.coral} /> : null}
        {!loading && sales.length === 0 ? <EmptyState title="No listings" body="No buy or sell posts yet." /> : null}
        {sales.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            saved={saved.has(post.id)}
            onPress={() => router.push(`/home/post/${post.id}`)}
            onToggleSave={() => user && void repo.toggleSave(user.uid, post.id)}
          />
        ))}
        <Text style={styles_publicProfileScreen.section}>Activities</Text>
        {!loading && activities.length === 0 ? <EmptyState title="No activities" body="No hosted activities yet." /> : null}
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
    </View>
  );
}

const styles_publicProfileScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { alignItems: 'center', paddingTop: 12, paddingBottom: 8 },
  name: { marginTop: 12, fontSize: 26, fontWeight: '800', color: colors.text },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  locText: { color: colors.textSecondary, fontWeight: '600' },
  signal: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  signalText: { color: colors.blue, fontWeight: '700' },
  section: { marginTop: 18, marginBottom: 10, marginHorizontal: 20, fontSize: 18, fontWeight: '800', color: colors.text },
});

// profile/edit-profile-screen.tsx
export function EditProfileScreen() {
  return (
    <RequireReadyUser>
      <EditProfileBody />
    </RequireReadyUser>
  );
}

function EditProfileBody() {
  const { user, updateUser } = useSession();
  const router = useRouter();
  const [name, setName] = useState(user?.displayName ?? '');
  const [photo, setPhoto] = useState<string[]>(user?.photoURL ? [user.photoURL] : []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!user) return;
    if (!name.trim()) {
      setError('Add your name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      let photoURL = user.photoURL;
      const next = photo[0];
      if (next && next !== user.photoURL) {
        photoURL = /^(https?:|data:)/.test(next)
          ? next
          : await repo.uploadImage(next, `avatars/${user.uid}/${Date.now()}.jpg`);
      }
      if (!next) photoURL = null;
      await updateUser({ displayName: name.trim(), photoURL });
      router.back();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles_editProfileScreen.screen}>
      <ScreenHeader title="Edit profile" />
      <View style={styles_editProfileScreen.content}>
        <PhotoPicker uris={photo} onChange={(uris) => setPhoto(uris.slice(-1))} max={1} />
        <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" />
        <Text style={styles_editProfileScreen.note}>Your area stays Camp Humphreys. You can reopen the area list from the home header.</Text>
        {error ? <ErrorText>{error}</ErrorText> : null}
        <PrimaryButton title={busy ? 'Saving…' : 'Save profile'} disabled={busy} onPress={() => void save()} />
        <Pressable onPress={() => setPhoto([])}>
          <Text style={styles_editProfileScreen.remove}>Remove photo</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles_editProfileScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20 },
  note: { color: colors.textSecondary, marginBottom: 16, lineHeight: 20 },
  remove: { marginTop: 16, textAlign: 'center', color: colors.textSecondary, fontWeight: '600' },
});

// profile/settings-screen.tsx
export function SettingsScreen() {
  return (
    <RequireReadyUser>
      <SettingsBody />
    </RequireReadyUser>
  );
}

function SettingsBody() {
  const { user, updateUser, signOut, deleteAccount, resetDemo, demoMode } = useSession();
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function confirmDelete() {
    Alert.alert('Delete account?', 'Your profile and posts will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setBusy(true);
          void deleteAccount()
            .catch((err) => setError(friendlyError(err)))
            .finally(() => setBusy(false));
        },
      },
    ]);
  }

  return (
    <View style={styles_settingsScreen.screen}>
      <ScreenHeader title="Settings" />
      <View style={styles_settingsScreen.content}>
        <Text style={styles_settingsScreen.label}>Account</Text>
        <Text style={styles_settingsScreen.email}>{user?.email}</Text>
        <View style={styles_settingsScreen.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles_settingsScreen.rowTitle}>Notifications</Text>
            <Text style={styles_settingsScreen.rowSub}>Saved for later. Push alerts are not on yet.</Text>
          </View>
          <Switch
            value={user?.notificationsEnabled ?? true}
            onValueChange={(value) => void updateUser({ notificationsEnabled: value })}
            trackColor={{ true: colors.coral, false: '#DDD' }}
          />
        </View>
        {demoMode ? (
          <View style={styles_settingsScreen.demo}>
            <Text style={styles_settingsScreen.rowTitle}>Demo mode</Text>
            <Text style={styles_settingsScreen.rowSub}>
              Posts stay on this device until you add Firebase keys in .env.
            </Text>
            <Pressable
              onPress={() => {
                Alert.alert('Reset demo data?', 'Sample posts come back and you will be signed out.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Reset', style: 'destructive', onPress: () => void resetDemo() },
                ]);
              }}>
              <Text style={styles_settingsScreen.link}>Reset demo data</Text>
            </Pressable>
          </View>
        ) : null}
        {error ? <ErrorText>{error}</ErrorText> : null}
        <Pressable
          style={styles_settingsScreen.signOut}
          onPress={() => {
            void signOut().then(() => router.replace('/login'));
          }}>
          <Text style={styles_settingsScreen.signOutText}>Sign out</Text>
        </Pressable>
        <Pressable onPress={confirmDelete} disabled={busy}>
          <Text style={styles_settingsScreen.delete}>{busy ? 'Deleting…' : 'Delete account'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles_settingsScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 6 },
  email: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  rowTitle: { fontWeight: '700', color: colors.text },
  rowSub: { color: colors.textSecondary, marginTop: 4, lineHeight: 20 },
  demo: { marginTop: 18, padding: 14, borderRadius: 16, backgroundColor: colors.bg },
  link: { marginTop: 10, color: colors.coral, fontWeight: '700' },
  signOut: {
    marginTop: 28,
    borderWidth: 1.5,
    borderColor: colors.text,
    borderRadius: 28,
    alignItems: 'center',
    paddingVertical: 14,
  },
  signOutText: { fontWeight: '700', color: colors.text },
  delete: { marginTop: 18, textAlign: 'center', color: colors.danger, fontWeight: '700' },
});

// profile/signal-screen.tsx
export function SignalScreen() {
  return (
    <RequireReadyUser>
      <SignalBody />
    </RequireReadyUser>
  );
}

function SignalBody() {
  const { user, updateUser } = useSession();
  const [handle, setHandle] = useState(user?.signalHandle ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const preview = signalUrl(handle);

  async function save() {
    setBusy(true);
    setError('');
    setSaved('');
    try {
      await updateUser({ signalHandle: handle.trim() || null });
      setSaved('Saved. People can reach you from your posts.');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles_signalScreen.screen}>
      <ScreenHeader title="Signal Contact" />
      <View style={styles_signalScreen.content}>
        <Text style={styles_signalScreen.lead}>
          Humphreys doesn’t message inside the app. Buyers and activity organizers reach you on Signal.
        </Text>
        <Field
          label="Signal username or phone"
          value={handle}
          onChangeText={setHandle}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="alex.morgan or +821012345678"
        />
        {preview ? <Text style={styles_signalScreen.preview}>{preview}</Text> : null}
        {error ? <ErrorText>{error}</ErrorText> : null}
        {saved ? <Text style={styles_signalScreen.saved}>{saved}</Text> : null}
        <PrimaryButton title={busy ? 'Saving…' : 'Save contact'} disabled={busy} onPress={() => void save()} />
        {preview ? (
          <Pressable style={styles_signalScreen.test} onPress={() => void openSignal(handle).catch((err) => setError(friendlyError(err)))}>
            <Text style={styles_signalScreen.testText}>Open in Signal</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles_signalScreen = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20 },
  lead: { color: colors.textSecondary, lineHeight: 22, marginBottom: 18 },
  preview: { color: colors.textSecondary, marginTop: -6, marginBottom: 14 },
  saved: { color: colors.green, marginBottom: 12, fontWeight: '600' },
  test: { marginTop: 16, alignItems: 'center' },
  testText: { color: colors.blue, fontWeight: '700' },
});
