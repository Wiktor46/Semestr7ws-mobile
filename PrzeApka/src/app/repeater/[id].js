import { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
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
import { useAuth } from '../../context/auth';
import {
  addQso,
  getRepeater,
  getRepeaterQsos,
  getRepeaterRating,
  rateRepeater,
} from '../../services/api';

const READABILITY_VALUES = [1, 2, 3, 4, 5];
const SIGNAL_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function formatDate(isoString) {
  if (!isoString) return 'b.d.';
  try {
    return new Date(isoString).toLocaleDateString('pl-PL');
  } catch {
    return isoString;
  }
}

function formatDateTime(isoString) {
  if (!isoString) return '-';
  try {
    return new Date(isoString).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

function formatShift(tx, rx) {
  if (typeof tx !== 'number' || typeof rx !== 'number') return '-';
  const diff = tx - rx;
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff.toFixed(4)} MHz`;
}

function statusStyle(status) {
  if (status === 'aktywny') {
    return { bg: '#dcfce7', text: '#166534' };
  }
  if (status === 'testowany') {
    return { bg: '#fef3c7', text: '#92400e' };
  }
  return { bg: '#fee2e2', text: '#991b1b' };
}

export default function RepeaterDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { user, token } = useAuth();

  const [repeater, setRepeater] = useState(null);
  const [qsos, setQsos] = useState([]);
  const [rating, setRating] = useState({
    positiveCount: 0,
    negativeCount: 0,
    userVote: null,
  });
  const [ratingLoading, setRatingLoading] = useState(false);
  const [ratingError, setRatingError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showQsoForm, setShowQsoForm] = useState(false);
  const [contactCallsign, setContactCallsign] = useState('');
  const [qsoQth, setQsoQth] = useState(user?.qth || '');
  const [readability, setReadability] = useState(5);
  const [signalStrength, setSignalStrength] = useState(9);
  const [notes, setNotes] = useState('');
  const [qsoSubmitting, setQsoSubmitting] = useState(false);
  const [qsoError, setQsoError] = useState('');

  const fetchRepeaterData = useCallback(async () => {
    if (!id) return null;
    const [repData, qsoData, ratingData] = await Promise.all([
      getRepeater(id),
      getRepeaterQsos(id),
      getRepeaterRating(id, token),
    ]);
    return {
      repeater: repData,
      qsos: Array.isArray(qsoData) ? qsoData : [],
      rating: ratingData || {
        positiveCount: 0,
        negativeCount: 0,
        userVote: null,
      },
    };
  }, [id, token]);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const result = await fetchRepeaterData();
      if (result) {
        setRepeater(result.repeater);
        setQsos(result.qsos);
        setRating(result.rating);
      }
    } catch (err) {
      setError(err.message || 'Nie udało się pobrać szczegółów przemiennika.');
    } finally {
      setLoading(false);
    }
  }, [id, fetchRepeaterData]);

  useEffect(() => {
    let active = true;
    fetchRepeaterData()
      .then((result) => {
        if (!active || !result) return;
        setRepeater(result.repeater);
        setQsos(result.qsos);
        setRating(result.rating);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Nie udało się pobrać szczegółów przemiennika.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchRepeaterData]);

  async function handleRate(isPositive) {
    if (!token) {
      router.push('/login');
      return;
    }
    setRatingError('');
    setRatingLoading(true);
    try {
      const updated = await rateRepeater(id, isPositive, token);
      if (updated) setRating(updated);
    } catch (err) {
      setRatingError(err.message || 'Nie udało się zapisać oceny.');
    } finally {
      setRatingLoading(false);
    }
  }

  async function handleAddQso() {
    if (!token) {
      router.push('/login');
      return;
    }
    if (!qsoQth.trim()) {
      setQsoError('Podaj swoje QTH.');
      return;
    }
    setQsoError('');
    setQsoSubmitting(true);
    try {
      await addQso(
        id,
        {
          contactCallsign: contactCallsign.trim() || null,
          qth: qsoQth.trim(),
          readability,
          signalStrength,
          rstSent: `${readability}${signalStrength}`,
          rstReceived: null,
          mode: repeater?.mode || null,
          notes: notes.trim() || null,
        },
        token
      );
      setContactCallsign('');
      setQsoQth(user?.qth || '');
      setReadability(5);
      setSignalStrength(9);
      setNotes('');
      setShowQsoForm(false);
      await loadData();
    } catch (err) {
      setQsoError(err.message || 'Nie udało się zapisać łączności.');
    } finally {
      setQsoSubmitting(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centerBox} edges={['bottom']}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Ładowanie danych przemiennika...</Text>
      </SafeAreaView>
    );
  }

  if (error || !repeater) {
    return (
      <SafeAreaView style={styles.centerBox} edges={['bottom']}>
        <Text style={styles.errorText}>
          {error || 'Nie znaleziono przemiennika.'}
        </Text>
        <Pressable style={styles.retryBtn} onPress={loadData}>
          <Text style={styles.retryBtnText}>Spróbuj ponownie</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const badgeColors = statusStyle(repeater.status);
  const ctcssText =
    repeater.ctcssTx || repeater.ctcssRx
      ? `${repeater.ctcssTx ?? '-'} / ${repeater.ctcssRx ?? '-'} Hz`
      : 'brak';

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Card */}
          <View style={styles.card}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.callsign}>{repeater.callsign}</Text>
                <Text style={styles.subHeader}>
                  Okręg SP{repeater.region} · {repeater.band} · {repeater.mode}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: badgeColors.bg },
                ]}
              >
                <Text
                  style={[styles.statusText, { color: badgeColors.text }]}
                >
                  {repeater.status}
                </Text>
              </View>
            </View>
          </View>

          {/* Rating Card */}
          <View style={styles.card}>
            <View style={styles.qsoHeader}>
              <Text style={styles.sectionTitle}>Ocena przemiennika</Text>
              {!user ? (
                <Text style={styles.ratingHint}>Zaloguj się, aby ocenić</Text>
              ) : null}
            </View>
            {ratingError ? (
              <Text style={styles.formError}>{ratingError}</Text>
            ) : null}
            <View style={styles.ratingRow}>
              <Pressable
                style={[
                  styles.ratingBtn,
                  rating.userVote === true && styles.ratingBtnPosActive,
                  ratingLoading && styles.submitDisabled,
                ]}
                onPress={() => handleRate(true)}
                disabled={ratingLoading}
              >
                <Text
                  style={[
                    styles.ratingBtnText,
                    rating.userVote === true && styles.ratingBtnPosTextActive,
                  ]}
                >
                  👍 Pozytywna ({rating.positiveCount})
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.ratingBtn,
                  rating.userVote === false && styles.ratingBtnNegActive,
                  ratingLoading && styles.submitDisabled,
                ]}
                onPress={() => handleRate(false)}
                disabled={ratingLoading}
              >
                <Text
                  style={[
                    styles.ratingBtnText,
                    rating.userVote === false && styles.ratingBtnNegTextActive,
                  ]}
                >
                  👎 Negatywna ({rating.negativeCount})
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Radio Parameters */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Parametry radiowe</Text>
            <DetailRow
              label="TX (nadawanie)"
              value={`${Number(repeater.txFrequency).toFixed(4)} MHz`}
            />
            <DetailRow
              label="RX (odbiór)"
              value={`${Number(repeater.rxFrequency).toFixed(4)} MHz`}
            />
            <DetailRow
              label="Shift"
              value={formatShift(repeater.txFrequency, repeater.rxFrequency)}
            />
            <DetailRow label="CTCSS (TX / RX)" value={ctcssText} />
            <DetailRow
              label="Sieć"
              value={repeater.network || 'brak sieci'}
            />
            <DetailRow label="Moc" value={`${repeater.power} W`} />
          </View>

          {/* Location & License */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Lokalizacja i pozwolenie</Text>
            <DetailRow label="QTH" value={repeater.qth} />
            <DetailRow
              label="Współrzędne"
              value={`${Number(repeater.latitude).toFixed(4)}, ${Number(repeater.longitude).toFixed(4)}`}
            />
            <DetailRow
              label="Wysokość n.p.m."
              value={
                repeater.altitudeMasl !== null &&
                repeater.altitudeMasl !== undefined
                  ? `${repeater.altitudeMasl} m`
                  : 'b.d.'
              }
            />
            <DetailRow
              label="Wysokość n.p.g."
              value={
                repeater.heightAgl !== null &&
                repeater.heightAgl !== undefined
                  ? `${repeater.heightAgl} m`
                  : 'b.d.'
              }
            />
            <DetailRow
              label="Ważność pozwolenia"
              value={formatDate(repeater.licenseExpirationDate)}
            />
          </View>

          {/* QSO Section */}
          <View style={styles.card}>
            <View style={styles.qsoHeader}>
              <Text style={styles.sectionTitle}>
                Łączności ({qsos.length})
              </Text>
              {user ? (
                <Pressable
                  style={styles.smallBtn}
                  onPress={() => {
                    if (!showQsoForm && !qsoQth && user?.qth) {
                      setQsoQth(user.qth);
                    }
                    setShowQsoForm((prev) => !prev);
                  }}
                >
                  <Text style={styles.smallBtnText}>
                    {showQsoForm ? 'Anuluj' : '+ Dodaj QSO'}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.smallBtnOutline}
                  onPress={() => router.push('/login')}
                >
                  <Text style={styles.smallBtnOutlineText}>
                    Zaloguj, aby dodać
                  </Text>
                </Pressable>
              )}
            </View>

            {showQsoForm ? (
              <View style={styles.qsoForm}>
                {qsoError ? (
                  <Text style={styles.formError}>{qsoError}</Text>
                ) : null}

                <Text style={styles.operatorHint}>
                  Operator: {user?.callsign}
                </Text>

                <TextInput
                  style={styles.input}
                  value={qsoQth}
                  onChangeText={setQsoQth}
                  placeholder="Twoje QTH * (np. Warszawa / KO02)"
                  placeholderTextColor="#94a3b8"
                />

                <View style={styles.scaleGroup}>
                  <Text style={styles.scaleLabel}>
                    Czytelność (1–5): {readability}
                  </Text>
                  <View style={styles.scaleRow}>
                    {READABILITY_VALUES.map((v) => (
                      <Pressable
                        key={v}
                        style={[
                          styles.scaleChip,
                          readability === v && styles.scaleChipActive,
                        ]}
                        onPress={() => setReadability(v)}
                      >
                        <Text
                          style={[
                            styles.scaleChipText,
                            readability === v && styles.scaleChipTextActive,
                          ]}
                        >
                          {v}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.scaleGroup}>
                  <Text style={styles.scaleLabel}>
                    Siła sygnału (1–9): {signalStrength}
                  </Text>
                  <View style={styles.scaleRow}>
                    {SIGNAL_VALUES.map((v) => (
                      <Pressable
                        key={v}
                        style={[
                          styles.scaleChip,
                          signalStrength === v && styles.scaleChipActive,
                        ]}
                        onPress={() => setSignalStrength(v)}
                      >
                        <Text
                          style={[
                            styles.scaleChipText,
                            signalStrength === v && styles.scaleChipTextActive,
                          ]}
                        >
                          {v}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <TextInput
                  style={styles.input}
                  value={contactCallsign}
                  onChangeText={setContactCallsign}
                  placeholder="Znak korespondenta (opcjonalnie, np. SQ5XYZ)"
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="characters"
                />

                <TextInput
                  style={[styles.input, styles.notesInput]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Uwagi (np. raport słyszalności)"
                  placeholderTextColor="#94a3b8"
                  multiline
                />

                <Pressable
                  style={[
                    styles.submitBtn,
                    qsoSubmitting && styles.submitDisabled,
                  ]}
                  onPress={handleAddQso}
                  disabled={qsoSubmitting}
                >
                  <Text style={styles.submitBtnText}>
                    {qsoSubmitting ? 'Zapisywanie...' : 'Zapisz łączność'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {qsos.length === 0 ? (
              <Text style={styles.emptyQso}>
                Brak zapisanych łączności dla tego przemiennika.
              </Text>
            ) : (
              qsos.map((q) => (
                <View key={q.id} style={styles.qsoItem}>
                  <View style={styles.qsoItemTop}>
                    <Text style={styles.qsoCallsigns}>
                      {q.userCallsign}
                      {q.contactCallsign ? ` ↔ ${q.contactCallsign}` : ''}
                    </Text>
                    <Text style={styles.qsoDate}>
                      {formatDateTime(q.contactDate)}
                    </Text>
                  </View>
                  <Text style={styles.qsoMeta}>
                    {q.mode || repeater.mode}
                    {q.qth ? ` · QTH: ${q.qth}` : ''}
                    {q.readability && q.signalStrength
                      ? ` · Czytelność: ${q.readability}/5 · Sygnał: ${q.signalStrength}/9`
                      : ` · Raport: ${q.rstSent || q.rstReceived || '-'}`}
                  </Text>
                  {q.notes ? (
                    <Text style={styles.qsoNotes}>{q.notes}</Text>
                  ) : null}
                </View>
              ))
            )}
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
    gap: 14,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f8fafc',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#475569',
  },
  errorText: {
    fontSize: 14,
    color: '#b91c1c',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callsign: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subHeader: {
    fontSize: 14,
    color: '#475569',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  detailLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    flexShrink: 1,
    textAlign: 'right',
  },
  qsoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  smallBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  smallBtnOutline: {
    borderWidth: 1,
    borderColor: '#2563eb',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnOutlineText: {
    color: '#2563eb',
    fontSize: 12,
    fontWeight: '600',
  },
  qsoForm: {
    gap: 10,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formError: {
    fontSize: 12,
    color: '#b91c1c',
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0f172a',
  },
  notesInput: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  operatorHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  scaleGroup: {
    gap: 6,
  },
  scaleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  scaleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  scaleChip: {
    minWidth: 32,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  scaleChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  scaleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  scaleChipTextActive: {
    color: '#ffffff',
  },
  ratingHint: {
    fontSize: 12,
    color: '#64748b',
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ratingBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  ratingBtnPosActive: {
    backgroundColor: '#dcfce7',
    borderColor: '#16a34a',
  },
  ratingBtnNegActive: {
    backgroundColor: '#fee2e2',
    borderColor: '#dc2626',
  },
  ratingBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  ratingBtnPosTextActive: {
    color: '#166534',
  },
  ratingBtnNegTextActive: {
    color: '#991b1b',
  },
  submitBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyQso: {
    fontSize: 13,
    color: '#64748b',
    fontStyle: 'italic',
  },
  qsoItem: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 3,
  },
  qsoItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qsoCallsigns: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  qsoDate: {
    fontSize: 11,
    color: '#64748b',
  },
  qsoMeta: {
    fontSize: 12,
    color: '#475569',
  },
  qsoNotes: {
    fontSize: 12,
    color: '#334155',
    marginTop: 2,
  },
});
