import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthoritySheet } from './src/components/AuthoritySheet';
import { CatAvatar } from './src/components/CatAvatar';
import { ServerModal } from './src/components/ServerModal';
import { AskScreen } from './src/screens/AskScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { TrainScreen } from './src/screens/TrainScreen';
import { CatCatApi } from './src/services/api';
import { Colors, Radii } from './src/theme/tokens';
import {
  AskResponse,
  CatProfile,
  CheckinItem,
  HealthResponse,
  MediaPayload,
  MethodologyCard,
  PrimarySource,
  TimelineEvent,
} from './src/types/api';

type TabKey = 'ask' | 'train' | 'library';

const DEFAULT_QUERY =
  '我想教4个月的小猫学会坐下和握手，但每次拿出冻干它就直接扑过来抓我手，静不下心怎么办？';

function MainApp() {
  const [tab, setTab] = useState<TabKey>('ask');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [connError, setConnError] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);

  const [cats, setCats] = useState<CatProfile[]>([]);
  const [selectedCatId, setSelectedCatId] = useState('cat_tuanzi');
  const [cards, setCards] = useState<MethodologyCard[]>([]);
  const [sources, setSources] = useState<PrimarySource[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);

  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [answer, setAnswer] = useState<AskResponse | null>(null);
  const [asking, setAsking] = useState(false);
  const [activeCardId, setActiveCardId] = useState('card_kitten_clicker_basics');
  const [checkins, setCheckins] = useState<CheckinItem[]>([]);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetCitations, setSheetCitations] = useState<PrimarySource[]>([]);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  const refreshTimeline = useCallback(async (catId: string) => {
    try {
      const evs = await CatCatApi.listTimeline(catId);
      setTimeline(evs);
    } catch {
      // ignore transient error
    }
  }, []);

  const refreshCheckins = useCallback(async (catId: string, cardId: string) => {
    try {
      const list = await CatCatApi.listCheckins(catId, cardId);
      setCheckins(list);
    } catch {
      // ignore
    }
  }, []);

  const runAsk = useCallback(
    async (params: {
      query: string;
      mode?: 'general' | 'food_scan';
      media?: MediaPayload | null;
      overrideCatId?: string;
    }) => {
      const targetCatId = params.overrideCatId || selectedCatId;
      if (params.overrideCatId) setSelectedCatId(params.overrideCatId);
      setAsking(true);
      try {
        const res = await CatCatApi.ask({
          cat_id: targetCatId,
          query: params.query,
          mode: params.mode,
          media: params.media,
        });
        setAnswer(res);
        if (res.primary_card_id) {
          setActiveCardId(res.primary_card_id);
          setCheckins(res.checkins ?? []);
        }
        refreshTimeline(targetCatId);
      } catch (err) {
        setConnError(err instanceof Error ? err.message : '请求失败');
        setServerModalVisible(true);
      } finally {
        setAsking(false);
      }
    },
    [selectedCatId, refreshTimeline]
  );

  const bootstrap = useCallback(async () => {
    setBooting(true);
    setConnError(null);
    try {
      const [h, catList, kb] = await Promise.all([
        CatCatApi.health(),
        CatCatApi.listCats(),
        CatCatApi.listKnowledge(),
      ]);
      setHealth(h);
      setCats(catList);
      setCards(kb.cards);
      setSources(kb.sources);
      const initialCat = catList[0]?.cat_id || 'cat_tuanzi';
      setSelectedCatId(initialCat);
      const initialAns = await CatCatApi.ask({
        cat_id: initialCat,
        query: DEFAULT_QUERY,
      });
      setAnswer(initialAns);
      if (initialAns.primary_card_id) {
        setActiveCardId(initialAns.primary_card_id);
        setCheckins(initialAns.checkins ?? []);
      }
      refreshTimeline(initialCat);
    } catch (err) {
      setHealth(null);
      setConnError(err instanceof Error ? err.message : '无法连接电脑端 CatCat 服务');
    } finally {
      setBooting(false);
    }
  }, [refreshTimeline]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const activeCat: CatProfile = cats.find((c) => c.cat_id === selectedCatId) ||
    cats[0] || {
      cat_id: 'cat_tuanzi',
      name: '团子',
      age_months: 4,
      life_stage: 'kitten',
      breed: '英国短毛猫',
      neutered: false,
      food_motivated: true,
      temperament: ['好奇'],
      primary_motivators: ['鸡肉冻干'],
      known_issues: [],
      notes: '',
    };

  const activeCard =
    cards.find((c) => c.card_id === activeCardId) || cards[0];

  const handleSelectCat = (catId: string) => {
    setSelectedCatId(catId);
    refreshCheckins(catId, activeCardId);
    refreshTimeline(catId);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />

      {/* Warm Playful Header (docs/05-DESIGN-SYSTEM.md) */}
      <LinearGradient colors={[Colors.headerTop, Colors.headerBottom]} style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.catIdentity}>
            <View style={styles.avatarBox}>
              <CatAvatar catId={activeCat.cat_id} size={36} />
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.greeting}>
                嗨，{activeCat.name}今天想学什么？
              </Text>
              <Text numberOfLines={1} style={styles.subGreeting}>
                {activeCat.age_months}月龄{activeCat.breed} ·{' '}
                {activeCat.food_motivated
                  ? `🍗 爱吃${activeCat.primary_motivators[0]}`
                  : `🪶 爱玩${activeCat.primary_motivators[0]}`}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.trustPill}
              onPress={() => {
                setSheetCitations(sources);
                setSheetVisible(true);
              }}
            >
              <Text numberOfLines={1} style={styles.trustPillText}>
                🛡 国际循证
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.gearBtn}
              onPress={() => setServerModalVisible(true)}
            >
              <Text style={{ fontSize: 15 }}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {cats.length > 0 && (
          <View style={styles.switcherRow}>
            {cats.map((c) => {
              const selected = c.cat_id === activeCat.cat_id;
              return (
                <TouchableOpacity
                  key={c.cat_id}
                  style={[styles.catPill, selected && styles.catPillActive]}
                  onPress={() => handleSelectCat(c.cat_id)}
                >
                  <Text style={[styles.catPillText, selected && { color: '#FFFFFF' }]}>
                    {c.cat_id === 'cat_naicha' ? '🐱' : '🐈'} {c.name} · {c.age_months}月
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </LinearGradient>

      {/* Main Content */}
      <View style={styles.body}>
        {booting ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={Colors.brand} />
            <Text style={styles.centerText}>正在唤醒养猫管家...</Text>
          </View>
        ) : !health ? (
          <View style={styles.centerState}>
            <Text style={{ fontSize: 40, marginBottom: 10 }}>📡</Text>
            <Text style={styles.errTitle}>还没连上电脑端的 CatCat 服务</Text>
            <Text style={styles.centerText}>{connError}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity style={styles.retryBtn} onPress={bootstrap}>
                <Text style={styles.retryText}>重新连接</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.configBtn}
                onPress={() => setServerModalVisible(true)}
              >
                <Text style={styles.configText}>手动填电脑 IP</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : tab === 'ask' ? (
          <AskScreen
            cat={activeCat}
            answer={answer}
            loading={asking}
            query={query}
            onChangeQuery={setQuery}
            onAsk={runAsk}
            onOpenCitations={(cites) => {
              setSheetCitations(cites.length ? cites : sources);
              setSheetVisible(true);
            }}
            onGoTrain={() => setTab('train')}
          />
        ) : tab === 'train' && activeCard ? (
          <TrainScreen
            cat={activeCat}
            card={activeCard}
            checkins={checkins}
            onCheckinsChange={setCheckins}
            onTimelineDirty={() => refreshTimeline(activeCat.cat_id)}
          />
        ) : (
          <LibraryScreen
            cat={activeCat}
            cards={cards}
            sources={sources}
            timeline={timeline}
            onPickTopic={(picked) => {
              const q = `帮我看看「${picked.title_zh}」该怎么做？`;
              setQuery(q);
              setTab('ask');
              runAsk({
                query: q,
                mode: picked.topic === 'food_safety' ? 'food_scan' : 'general',
              });
            }}
          />
        )}
      </View>

      {/* Clean 3-Tab Bottom Bar (docs/05-DESIGN-SYSTEM.md) */}
      <SafeAreaView edges={['bottom']} style={styles.bottomSafe}>
        <View style={styles.bottomBar}>
          {(
            [
              { key: 'ask', icon: '🐾', label: '问管家' },
              { key: 'train', icon: '🎯', label: '练一练' },
              { key: 'library', icon: '📖', label: '养猫宝典' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={styles.tabBtn}
                onPress={() => {
                  setTab(item.key);
                  if (item.key === 'library') refreshTimeline(activeCat.cat_id);
                }}
              >
                <Text style={styles.tabIcon}>{item.icon}</Text>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>

      <AuthoritySheet
        visible={sheetVisible}
        citations={sheetCitations}
        onClose={() => setSheetVisible(false)}
      />

      <ServerModal
        visible={serverModalVisible}
        health={health}
        errorText={connError}
        onClose={() => setServerModalVisible(false)}
        onReconnect={bootstrap}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.headerTop,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#916134',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  greeting: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  subGreeting: {
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustPill: {
    backgroundColor: Colors.trustSoft,
    borderWidth: 1,
    borderColor: Colors.trustBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  trustPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.trust,
  },
  gearBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switcherRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 11,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.line,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  catPillActive: {
    backgroundColor: Colors.ink,
    borderColor: Colors.ink,
  },
  catPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.muted,
  },
  body: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  errTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
    marginBottom: 6,
  },
  centerText: {
    fontSize: 13,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
  retryBtn: {
    backgroundColor: Colors.brand,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  configBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  configText: {
    color: Colors.ink,
    fontWeight: '600',
    fontSize: 13,
  },
  bottomSafe: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  bottomBar: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingBottom: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  tabIcon: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#9C9288',
  },
  tabLabelActive: {
    color: Colors.brandDeep,
    fontWeight: '800',
  },
});
