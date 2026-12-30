import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/auth';
import { proposeRepeater } from '../services/api';

const REGIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const BANDS = ['10', '6', '2', '70c', '23c'];
const MODES = ['Fm', 'dmr', 'dstar', 'c4fm'];
const NETWORKS = ['', 'fmlink', 'fmpoland', 'echolink', 'sqlink', 'minilink'];
const STATUSES = ['testowany', 'aktywny', 'nieaktywny'];

function toNullableNumber(val) {
  const trimmed = String(val ?? '').trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

function toRequiredNumber(val) {
  const trimmed = String(val ?? '').trim().replace(',', '.');
  if (!trimmed) return NaN;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

function ChipGroup({ label, options, value, onChange, formatLabel }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((opt) => {
          const active = value === opt;
          return (
            <Pressable
              key={String(opt)}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onChange(opt)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {formatLabel ? formatLabel(opt) : String(opt)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ProposeRepeaterScreen() {
  const { user, token } = useAuth();

  const [callsign, setCallsign] = useState('');
  const [region, setRegion] = useState(5);
  const [band, setBand] = useState('2');
  const [mode, setMode] = useState('Fm');
  const [network, setNetwork] = useState('');
  const [repeaterStatus, setRepeaterStatus] = useState('testowany');
  const [qth, setQth] = useState('');
  const [rxFrequency, setRxFrequency] = useState('');
  const [txFrequency, setTxFrequency] = useState('');
  const [ctcssRx, setCtcssRx] = useState('');
  const [ctcssTx, setCtcssTx] = useState('');
  const [power, setPower] = useState('5');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [altitudeMasl, setAltitudeMasl] = useState('');
  const [heightAgl, setHeightAgl] = useState('');
  const [comment, setComment] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!user || !token) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerBox}>
          <Text style={styles.title}>Wymagane logowanie</Text>
          <Text style={styles.subtitle}>
            Zaloguj się, aby wysłać zgłoszenie przemiennika do administratora.
          </Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace('/login')}
          >
            <Text style={styles.primaryButtonText}>Przejdź do logowania</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.secondaryButtonText}>Wróć na mapę</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  async function handleSubmit() {
    if (!callsign.trim() || !qth.trim()) {
      setError('Podaj znak przemiennika i QTH.');
      return;
    }

    const rx = toRequiredNumber(rxFrequency);
    const tx = toRequiredNumber(txFrequency);
    const lat = toRequiredNumber(latitude);
    const lng = toRequiredNumber(longitude);
    const pwr = toRequiredNumber(power);

    if (!Number.isFinite(rx) || !Number.isFinite(tx)) {
      setError('Podaj poprawne częstotliwości RX i TX (w MHz).');
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setError('Podaj poprawne współrzędne geograficzne (Lat i Lng).');
      return;
    }
    if (!Number.isFinite(pwr) || pwr < 1 || pwr > 15) {
      setError('Moc musi być liczbą z zakresu 1–15 W.');
      return;
    }

    const cRx = toNullableNumber(ctcssRx);
    const cTx = toNullableNumber(ctcssTx);
    const alt = toNullableNumber(altitudeMasl);
    const agl = toNullableNumber(heightAgl);

    if (
      Number.isNaN(cRx) ||
      Number.isNaN(cTx) ||
      Number.isNaN(alt) ||
      Number.isNaN(agl)
    ) {
      setError('Sprawdź poprawność pól liczbowych (CTCSS / wysokości).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await proposeRepeater(
        {
          callsign: callsign.trim().toUpperCase(),
          region,
          mode,
          band,
          network: network || null,
          qth: qth.trim(),
          rxFrequency: rx,
          txFrequency: tx,
          ctcssRx: cRx,
          ctcssTx: cTx,
          power: Math.round(pwr),
          repeaterStatus,
          latitude: lat,
          longitude: lng,
          altitudeMasl: alt,
          heightAgl: agl,
          comment: comment.trim() || null,
        },
        token
      );
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Nie udało się wysłać zgłoszenia.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerBox}>
          <Text style={styles.title}>Zgłoszenie wysłane</Text>
          <Text style={styles.subtitle}>
            Przemiennik {callsign.trim().toUpperCase()} został przekazany do
            akceptacji przez administratora.
          </Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.primaryButtonText}>Wróć na mapę</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Dane podstawowe</Text>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Znak przemiennika *</Text>
              <TextInput
                style={styles.input}
                value={callsign}
                onChangeText={setCallsign}
                placeholder="np. SR5WA"
                placeholderTextColor="#9ca3af"
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!submitting}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>QTH (lokalizacja) *</Text>
              <TextInput
                style={styles.input}
                value={qth}
                onChangeText={setQth}
                placeholder="np. Warszawa"
                placeholderTextColor="#9ca3af"
                editable={!submitting}
              />
            </View>

            <ChipGroup
              label="Okręg *"
              options={REGIONS}
              value={region}
              onChange={setRegion}
            />

            <ChipGroup
              label="Pasmo *"
              options={BANDS}
              value={band}
              onChange={setBand}
            />

            <ChipGroup
              label="Emisja *"
              options={MODES}
              value={mode}
              onChange={setMode}
            />

            <ChipGroup
              label="Sieć"
              options={NETWORKS}
              value={network}
              onChange={setNetwork}
              formatLabel={(v) => (v ? v : 'brak')}
            />

            <ChipGroup
              label="Status"
              options={STATUSES}
              value={repeaterStatus}
              onChange={setRepeaterStatus}
            />

            <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
              Parametry radiowe
            </Text>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>RX (MHz) *</Text>
                <TextInput
                  style={styles.input}
                  value={rxFrequency}
                  onChangeText={setRxFrequency}
                  placeholder="145.050"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>TX (MHz) *</Text>
                <TextInput
                  style={styles.input}
                  value={txFrequency}
                  onChangeText={setTxFrequency}
                  placeholder="145.650"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>CTCSS RX (Hz)</Text>
                <TextInput
                  style={styles.input}
                  value={ctcssRx}
                  onChangeText={setCtcssRx}
                  placeholder="opcjonalnie"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>CTCSS TX (Hz)</Text>
                <TextInput
                  style={styles.input}
                  value={ctcssTx}
                  onChangeText={setCtcssTx}
                  placeholder="opcjonalnie"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Moc (1–15 W) *</Text>
              <TextInput
                style={styles.input}
                value={power}
                onChangeText={setPower}
                placeholder="5"
                placeholderTextColor="#9ca3af"
                keyboardType="number-pad"
                editable={!submitting}
              />
            </View>

            <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
              Lokalizacja
            </Text>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>Szerokość (Lat) *</Text>
                <TextInput
                  style={styles.input}
                  value={latitude}
                  onChangeText={setLatitude}
                  placeholder="52.2297"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>Długość (Lng) *</Text>
                <TextInput
                  style={styles.input}
                  value={longitude}
                  onChangeText={setLongitude}
                  placeholder="21.0122"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>Wys. n.p.m. (m)</Text>
                <TextInput
                  style={styles.input}
                  value={altitudeMasl}
                  onChangeText={setAltitudeMasl}
                  placeholder="opcjonalnie"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
              <View style={[styles.fieldGroup, styles.halfField]}>
                <Text style={styles.label}>Wys. n.p.g. (m)</Text>
                <TextInput
                  style={styles.input}
                  value={heightAgl}
                  onChangeText={setHeightAgl}
                  placeholder="opcjonalnie"
                  placeholderTextColor="#9ca3af"
                  keyboardType="decimal-pad"
                  editable={!submitting}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Komentarz dla administratora</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={comment}
                onChangeText={setComment}
                placeholder="Dodatkowe informacje..."
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={3}
                editable={!submitting}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                submitting && styles.buttonDisabled,
                pressed && !submitting && styles.buttonPressed,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryButtonText}>Wyślij zgłoszenie</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 12,
  },
  sectionSpacing: {
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  halfField: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#ffffff',
  },
  textArea: {
    height: 84,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  chipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  chipText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  primaryButton: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '500',
  },
});
