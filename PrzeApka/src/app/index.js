import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RepeaterMap from '../components/RepeaterMap';
import { useAuth } from '../context/auth';
import { getRepeaters } from '../services/api';

const BANDS = ['', '10m', '6m', '2m', '70cm', '23cm'];
const MODES = ['', 'FM', 'DMR', 'DSTAR', 'C4FM'];
const STATUSES = ['', 'aktywny', 'testowany', 'nieaktywny'];
const REGIONS = ['', 1, 2, 3, 4, 5, 6, 7, 8, 9];

function FilterRow({ label, options, value, onChange, formatOption }) {
  const selected = Array.isArray(value) ? value : [];

  function handlePress(opt) {
    if (opt === '') {
      onChange([]);
      return;
    }
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterRow}
    >
      <Text style={styles.filterLabel}>{label}:</Text>
      {options.map((opt) => {
        const active =
          opt === '' ? selected.length === 0 : selected.includes(opt);
        return (
          <Pressable
            key={String(opt)}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => handlePress(opt)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {opt === ''
                ? 'Wszystkie'
                : formatOption
                  ? formatOption(opt)
                  : String(opt)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function IndexScreen() {
  const { user, logout } = useAuth();

  const [repeaters, setRepeaters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('map');
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState('');
  const [band, setBand] = useState([]);
  const [mode, setMode] = useState([]);
  const [status, setStatus] = useState([]);
  const [region, setRegion] = useState([]);

  const loadRepeaters = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getRepeaters({
        search: search.trim(),
        band: band.join(','),
        mode: mode.join(','),
        status: status.join(','),
        region: region.join(','),
      });
      setRepeaters(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Nie udało się pobrać przemienników.');
    } finally {
      setLoading(false);
    }
  }, [search, band, mode, status, region]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRepeaters();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadRepeaters]);

  const handleSelectRepeater = useCallback((id) => {
    router.navigate(`/repeater/${id}`);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Top Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>PrzeApka</Text>
          <Text style={styles.subtitle}>
            Przemienniki: {repeaters.length}
          </Text>
        </View>

        <View style={styles.headerActions}>
          {user ? (
            <>
              <Pressable
                style={styles.loginBtn}
                onPress={() => router.push('/propose')}
              >
                <Text style={styles.loginBtnText}>+ Zgłoś</Text>
              </Pressable>
              <Pressable
                style={styles.authBadge}
                onPress={() => router.push('/feedback')}
              >
                <Text style={styles.authBadgeText}>Feedback</Text>
              </Pressable>
              <Pressable style={styles.authBadge} onPress={logout}>
                <Text style={styles.authBadgeText}>{user.callsign} · Wyloguj</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              style={styles.loginBtn}
              onPress={() => router.push('/login')}
            >
              <Text style={styles.loginBtnText}>Zaloguj</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Search & Controls */}
      <View style={styles.controlsBar}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Szukaj znaku lub QTH..."
          placeholderTextColor="#94a3b8"
          autoCapitalize="characters"
        />

        <Pressable
          style={[styles.controlBtn, showFilters && styles.controlBtnActive]}
          onPress={() => setShowFilters((prev) => !prev)}
        >
          <Text
            style={[
              styles.controlBtnText,
              showFilters && styles.controlBtnTextActive,
            ]}
          >
            Filtry
          </Text>
        </Pressable>

        <Pressable
          style={styles.controlBtn}
          onPress={() =>
            setViewMode((prev) => (prev === 'map' ? 'list' : 'map'))
          }
        >
          <Text style={styles.controlBtnText}>
            {viewMode === 'map' ? 'Lista' : 'Mapa'}
          </Text>
        </Pressable>
      </View>

      {/* Collapsible Filter Chips */}
      {showFilters ? (
        <View style={styles.filtersPanel}>
          <FilterRow
            label="Pasmo"
            options={BANDS}
            value={band}
            onChange={setBand}
          />
          <FilterRow
            label="Emisja"
            options={MODES}
            value={mode}
            onChange={setMode}
          />
          <FilterRow
            label="Status"
            options={STATUSES}
            value={status}
            onChange={setStatus}
          />
          <FilterRow
            label="Okręg"
            options={REGIONS}
            value={region}
            onChange={setRegion}
            formatOption={(r) => `SP${r}`}
          />
        </View>
      ) : null}

      {/* Error Banner */}
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={loadRepeaters}>
            <Text style={styles.retryText}>Ponów</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Main Content: Map or List */}
      <View style={styles.content}>
        {viewMode === 'map' ? (
          <RepeaterMap
            repeaters={repeaters}
            onSelectRepeater={handleSelectRepeater}
          />
        ) : (
          <FlatList
            data={repeaters}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshing={loading}
            onRefresh={loadRepeaters}
            ListEmptyComponent={
              !loading ? (
                <Text style={styles.emptyText}>
                  Brak przemienników dla wybranych filtrów.
                </Text>
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable
                style={styles.listItem}
                onPress={() => handleSelectRepeater(item.id)}
              >
                <View style={styles.listItemTop}>
                  <Text style={styles.callsign}>{item.callsign}</Text>
                  <Text style={styles.badge}>
                    {item.band} · {item.mode}
                  </Text>
                </View>
                <Text style={styles.freqText}>
                  TX {Number(item.txFrequency).toFixed(4)} / RX{' '}
                  {Number(item.rxFrequency).toFixed(4)} MHz
                </Text>
                <Text style={styles.qthText}>{item.qth}</Text>
              </Pressable>
            )}
          />
        )}

        {loading ? (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color="#2563eb" />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loginBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  authBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  authBadgeText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: '600',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchInput: {
    flex: 1,
    height: 38,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  controlBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlBtnActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  controlBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  controlBtnTextActive: {
    color: '#ffffff',
  },
  filtersPanel: {
    backgroundColor: '#f8fafc',
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 6,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginRight: 2,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  chipText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#fecaca',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12,
    flex: 1,
  },
  retryText: {
    color: '#2563eb',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 10,
  },
  content: {
    flex: 1,
  },
  loadingPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listContent: {
    padding: 12,
    gap: 10,
  },
  listItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  listItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callsign: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  freqText: {
    fontSize: 13,
    color: '#334155',
  },
  qthText: {
    fontSize: 12,
    color: '#64748b',
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 40,
    fontSize: 14,
  },
});
