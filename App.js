import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL = "const API_URL = "https://mesh-ai-i3es.onrender.com/api/chat";

const COLORS = {
  background: "#FFF7FC",
  white: "#FFFFFF",
  pink: "#E96AB8",
  pinkDark: "#D94FA7",
  pinkLight: "#FCE5F3",
  purple: "#9B78C9",
  cyan: "#8EDFE2",
  text: "#292331",
  muted: "#8E8492",
  border: "#F2E4EF",
  assistant: "#FFFFFF",
};

function Bubble({ children, user }) {
  return (
    <View style={[styles.bubble, user ? styles.userBubble : styles.aiBubble]}>
      <Text style={[styles.bubbleText, user && styles.userBubbleText]}>
        {children}
      </Text>
    </View>
  );
}

function ActionTile({ icon, title, subtitle, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.82} style={styles.actionTile} onPress={onPress}>
      <View style={styles.tileIcon}>
        <Text style={styles.tileIconText}>{icon}</Text>
      </View>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  const [screen, setScreen] = useState("home");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [connection, setConnection] = useState("unknown");
  const [history, setHistory] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (screen === "chat") {
      const timer = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [messages, screen, sending]);

  function startNewChat() {
    if (messages.length > 0) {
      setHistory((old) => [
        {
          id: String(Date.now()),
          title: messages.find((m) => m.role === "user")?.content?.slice(0, 42) || "New conversation",
          messages,
        },
        ...old,
      ].slice(0, 15));
    }
    setMessages([]);
    setInput("");
    setScreen("chat");
  }

  function openSavedChat(item) {
    setMessages(item.messages || []);
    setScreen("chat");
  }

  async function sendMessage() {
    const message = input.trim();
    if (!message || sending) return;

    const nextMessages = [...messages, { role: "user", content: message }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    setConnection("checking");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });

      const raw = await response.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          `Server imerudisha jibu lisilo JSON (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        const serverMessage =
          data.error || data.message || data.reply || `HTTP ${response.status}`;
        throw new Error(String(serverMessage));
      }

      const reply =
        data.reply ??
        data.response ??
        data.text ??
        data.message ??
        data.output ??
        data.choices?.[0]?.message?.content;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error(
          "Server imefikiwa lakini haijarudisha jibu linalotambulika. Kagua format ya response kwenye server.js."
        );
      }

      setMessages((old) => [...old, { role: "assistant", content: reply.trim() }]);
      setConnection("online");
    } catch (error) {
      setConnection("error");
      let friendly = error?.message || "Tatizo lisilojulikana limetokea.";
      if (error?.name === "AbortError") {
        friendly =
          "Server imechelewa kujibu (timeout). Render inaweza kuwa imeamka au OpenAI request imechukua muda.";
      } else if (
        friendly.toLowerCase().includes("network request failed") ||
        friendly.toLowerCase().includes("failed to fetch")
      ) {
        friendly =
          "Simu haijaweza kufikia server. Angalia internet, Render service, na URL ya API.";
      }

      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          content: `Samahani, sijapata jibu kutoka MeshAI.\n\nSababu: ${friendly}\n\nJaribu tena baada ya muda. Ikiendelea, kagua Render Logs.`,
          error: true,
        },
      ]);
    } finally {
      clearTimeout(timeoutId);
      setSending(false);
    }
  }

  function showVoiceNotice() {
    Alert.alert(
      "MeshAI Voice Pulse",
      "Voice recognition halisi inahitaji Android Development Build na microphone speech-recognition module. Expo Go pekee haiwezi kuiwasha kwa uhakika. Tutaiongeza kwenye hatua ya APK bila kuweka kitufe cha uongo.",
      [{ text: "Sawa", style: "default" }]
    );
  }

  function showScreenShareNotice() {
    Alert.alert(
      "Screen sharing",
      "Kushare screen halisi kunahitaji Android MediaProjection permission na native development build. Kipengele hiki hakipatikani kwa App.js pekee ndani ya Expo Go.",
      [{ text: "Nimeelewa" }]
    );
  }

  function Header({ title, back = false, right }) {
    return (
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerSide}
          onPress={() => (back ? setScreen("home") : setScreen("home"))}
        >
          <Text style={styles.headerBack}>{back ? "‹" : "✿"}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <TouchableOpacity style={styles.headerSide} onPress={right?.onPress}>
          <Text style={styles.headerMore}>{right?.label || "⋯"}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === "voice") {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <Header title="Voice Pulse" back />
        <View style={styles.voiceScreen}>
          <Text style={styles.voiceHeading}>AI Voice Recognition</Text>
          <View style={styles.orbOuter}>
            <View style={styles.orbInner}>
              <Text style={styles.orbSpark}>✦</Text>
            </View>
          </View>
          <Text style={styles.voiceDescription}>
            Speak naturally with MeshAI
          </Text>
          <View style={styles.voiceFeatureRow}>
            <View style={styles.voiceFeature}>
              <Text style={styles.voiceFeatureIcon}>〰</Text>
              <Text style={styles.voiceFeatureTitle}>Voice clarity</Text>
              <Text style={styles.voiceFeatureSub}>Boost</Text>
            </View>
            <View style={styles.voiceFeature}>
              <Text style={styles.voiceFeatureIcon}>◉</Text>
              <Text style={styles.voiceFeatureTitle}>Instant speech</Text>
              <Text style={styles.voiceFeatureSub}>Capture</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.micButton} onPress={showVoiceNotice}>
            <Text style={styles.micButtonText}>🎙</Text>
          </TouchableOpacity>
          <Text style={styles.smallNote}>
            Microphone recognition will be activated in the Android build.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (screen === "chat") {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <Header
          title="Smart Chat"
          back
          right={{ label: "＋", onPress: startNewChat }}
        />
        <KeyboardAvoidingView
          style={styles.chatContainer}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
        >
          <ScrollView
            ref={scrollRef}
            style={styles.messages}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
          >
            {messages.length === 0 && (
              <View style={styles.emptyChat}>
                <View style={styles.miniOrb}>
                  <Text style={styles.miniOrbText}>✦</Text>
                </View>
                <Text style={styles.emptyTitle}>Hello! I'm MeshAI</Text>
                <Text style={styles.emptySubtitle}>
                  What would you like to explore today?
                </Text>
                <View style={styles.promptWrap}>
                  {[
                    "Explain something to me",
                    "Help me write code",
                    "Give me business ideas",
                  ].map((prompt) => (
                    <TouchableOpacity
                      key={prompt}
                      style={styles.promptChip}
                      onPress={() => setInput(prompt)}
                    >
                      <Text style={styles.promptText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
            {messages.map((item, index) => (
              <View
                key={`${index}-${item.role}`}
                style={[
                  styles.messageRow,
                  item.role === "user" ? styles.userRow : styles.aiRow,
                ]}
              >
                {item.role === "assistant" && (
                  <View style={styles.avatarSmall}>
                    <Text style={styles.avatarSmallText}>✿</Text>
                  </View>
                )}
                <Bubble user={item.role === "user"}>
                  {item.content}
                </Bubble>
                {item.role === "user" && (
                  <View style={styles.userAvatar}>
                    <Text style={styles.userAvatarText}>M</Text>
                  </View>
                )}
              </View>
            ))}
            {sending && (
              <View style={[styles.messageRow, styles.aiRow]}>
                <View style={styles.avatarSmall}>
                  <Text style={styles.avatarSmallText}>✿</Text>
                </View>
                <View style={styles.typingBubble}>
                  <ActivityIndicator color={COLORS.pinkDark} size="small" />
                  <Text style={styles.typingText}>MeshAI is thinking...</Text>
                </View>
              </View>
            )}
          </ScrollView>
          <View style={styles.inputDock}>
            <TouchableOpacity style={styles.inputExtra} onPress={showScreenShareNotice}>
              <Text style={styles.inputExtraText}>⌁</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.chatInput}
              placeholder="Ask me something..."
              placeholderTextColor={COLORS.muted}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={4000}
              editable={!sending}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
            />
            <TouchableOpacity style={styles.inputMic} onPress={showVoiceNotice}>
              <Text style={styles.inputMicText}>🎙</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendButton, (!input.trim() || sending) && styles.sendDisabled]}
              onPress={sendMessage}
              disabled={!input.trim() || sending}
            >
              <Text style={styles.sendButtonText}>➤</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.connectionLine}>
            <View
              style={[
                styles.connectionDot,
                connection === "online" && styles.dotOnline,
                connection === "error" && styles.dotError,
              ]}
            />
            <Text style={styles.connectionText}>
              {connection === "online"
                ? "Connected"
                : connection === "error"
                ? "Connection issue — see last message"
                : "MeshAI"}
            </Text>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <ScrollView contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
        <View style={styles.homeTop}>
          <View style={styles.profileCircle}>
            <Text style={styles.profileText}>M</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton} onPress={() => Alert.alert("MeshAI", "Welcome to your AI workspace!")}>
            <Text style={styles.notificationText}>♧</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.greeting}>Hello, <Text style={styles.greetingPink}>Ask Me</Text></Text>
        <Text style={styles.greeting}>Anything You Need</Text>
        <Text style={styles.homeSubheading}>Your creative AI companion</Text>

        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.smartChatPill} onPress={() => setScreen("chat")}>
            <Text style={styles.smartChatText}>Smart Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roundQuick} onPress={() => setScreen("voice")}>
            <Text style={styles.quickIcon}>🎙</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roundQuick} onPress={showScreenShareNotice}>
            <Text style={styles.quickIcon}>▧</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.roundQuick} onPress={() => Alert.alert("MeshAI Images", "AI image creation will be connected in a later update.")}>
            <Text style={styles.quickIcon}>✧</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tilesRow}>
          <ActionTile
            icon="✿"
            title="Begin Smart Chat"
            subtitle="Ask anything"
            onPress={() => setScreen("chat")}
          />
          <ActionTile
            icon="◉"
            title="Voice Pulse"
            subtitle="Voice assistant"
            onPress={() => setScreen("voice")}
          />
          <ActionTile
            icon="▧"
            title="Screen Share"
            subtitle="Coming in APK"
            onPress={showScreenShareNotice}
          />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Chat History</Text>
          <TouchableOpacity onPress={() => Alert.alert("Chat History", history.length ? `${history.length} saved conversation(s)` : "No saved chats yet.")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {history.length === 0 ? (
          <View style={styles.historyEmpty}>
            <Text style={styles.historyEmptyIcon}>▤</Text>
            <Text style={styles.historyEmptyText}>Your recent conversations will appear here.</Text>
          </View>
        ) : (
          history.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.historyItem}
              onPress={() => openSavedChat(item)}
            >
              <View style={styles.historyIcon}>
                <Text style={styles.historyIconText}>▤</Text>
              </View>
              <Text style={styles.historyTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.historyArrow}>↗</Text>
            </TouchableOpacity>
          ))
        )}

        <TouchableOpacity style={styles.newChatButton} onPress={startNewChat}>
          <Text style={styles.newChatButtonText}>＋  Start a new chat</Text>
        </TouchableOpacity>
        <Text style={styles.footerText}>MESHAI  •  YOUR AI, YOUR IDEAS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  homeContent: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 32 },
  homeTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  profileCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#F7C7E5", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: COLORS.white },
  profileText: { color: COLORS.pinkDark, fontSize: 22, fontWeight: "800" },
  notificationButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center", elevation: 2 },
  notificationText: { color: COLORS.text, fontSize: 25 },
  greeting: { fontSize: 30, lineHeight: 36, fontWeight: "800", color: COLORS.text, letterSpacing: -0.8 },
  greetingPink: { color: COLORS.pink },
  homeSubheading: { color: COLORS.muted, fontSize: 14, marginTop: 8, marginBottom: 22 },
  quickRow: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 22 },
  smartChatPill: { backgroundColor: COLORS.white, paddingHorizontal: 21, height: 48, borderRadius: 25, justifyContent: "center", elevation: 1 },
  smartChatText: { color: COLORS.text, fontWeight: "700", fontSize: 14 },
  roundQuick: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.white, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: COLORS.border },
  quickIcon: { fontSize: 18 },
  tilesRow: { flexDirection: "row", gap: 10, marginBottom: 28 },
  actionTile: { flex: 1, minHeight: 142, backgroundColor: COLORS.white, borderRadius: 22, padding: 13, justifyContent: "space-between", borderWidth: 1, borderColor: "#F7EAF3", elevation: 1 },
  tileIcon: { width: 39, height: 39, borderRadius: 20, backgroundColor: COLORS.pinkLight, alignItems: "center", justifyContent: "center" },
  tileIconText: { color: COLORS.pinkDark, fontSize: 19 },
  tileTitle: { color: COLORS.text, fontSize: 13, lineHeight: 17, fontWeight: "700", marginTop: 12 },
  tileSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  sectionHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 13 },
  sectionTitle: { fontSize: 21, fontWeight: "800", color: COLORS.text },
  seeAll: { color: COLORS.muted, fontSize: 13 },
  historyEmpty: { minHeight: 82, borderRadius: 18, backgroundColor: "#FFF0F8", alignItems: "center", justifyContent: "center", padding: 16 },
  historyEmptyIcon: { fontSize: 22, color: COLORS.pink },
  historyEmptyText: { color: COLORS.muted, fontSize: 12, marginTop: 5, textAlign: "center" },
  historyItem: { backgroundColor: COLORS.white, borderRadius: 16, padding: 13, flexDirection: "row", alignItems: "center", marginBottom: 9, borderWidth: 1, borderColor: COLORS.border },
  historyIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.pinkLight, alignItems: "center", justifyContent: "center", marginRight: 11 },
  historyIconText: { color: COLORS.pinkDark, fontSize: 17 },
  historyTitle: { flex: 1, color: COLORS.text, fontSize: 13, fontWeight: "600" },
  historyArrow: { color: COLORS.muted, fontSize: 19, marginLeft: 8 },
  newChatButton: { backgroundColor: COLORS.pink, borderRadius: 16, height: 51, alignItems: "center", justifyContent: "center", marginTop: 15, elevation: 2 },
  newChatButtonText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  footerText: { textAlign: "center", color: "#B7A8B5", fontSize: 10, letterSpacing: 2, marginTop: 24 },
  header: { height: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  headerSide: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  headerBack: { fontSize: 34, color: COLORS.text, lineHeight: 38 },
  headerMore: { fontSize: 27, color: COLORS.text },
  headerTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  chatContainer: { flex: 1 },
  messages: { flex: 1 },
  messagesContent: { padding: 16, paddingBottom: 24, flexGrow: 1 },
  emptyChat: { flex: 1, minHeight: 430, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  miniOrb: { width: 82, height: 82, borderRadius: 41, backgroundColor: "#F7B9E2", alignItems: "center", justifyContent: "center", borderWidth: 5, borderColor: "#FDEBFA", marginBottom: 20, elevation: 5 },
  miniOrbText: { color: COLORS.white, fontSize: 35 },
  emptyTitle: { color: COLORS.text, fontSize: 23, fontWeight: "800" },
  emptySubtitle: { color: COLORS.muted, fontSize: 13, marginTop: 7, textAlign: "center" },
  promptWrap: { marginTop: 20, gap: 9, width: "100%" },
  promptChip: { backgroundColor: COLORS.white, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 12, paddingHorizontal: 15 },
  promptText: { color: COLORS.text, fontSize: 13, textAlign: "center" },
  messageRow: { flexDirection: "row", alignItems: "flex-end", marginBottom: 15, gap: 8 },
  userRow: { justifyContent: "flex-end" },
  aiRow: { justifyContent: "flex-start" },
  bubble: { maxWidth: "82%", borderRadius: 20, paddingHorizontal: 15, paddingVertical: 12 },
  userBubble: { backgroundColor: COLORS.pink, borderBottomRightRadius: 6 },
  aiBubble: { backgroundColor: COLORS.white, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: COLORS.border },
  bubbleText: { color: COLORS.text, fontSize: 14, lineHeight: 21 },
  userBubbleText: { color: COLORS.white },
  avatarSmall: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.pinkLight, alignItems: "center", justifyContent: "center" },
  avatarSmallText: { color: COLORS.pinkDark, fontSize: 17 },
  userAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#E8DDF5", alignItems: "center", justifyContent: "center" },
  userAvatarText: { color: "#775A9B", fontWeight: "800" },
  typingBubble: { flexDirection: "row", gap: 9, alignItems: "center", backgroundColor: COLORS.white, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  typingText: { color: COLORS.muted, fontSize: 12 },
  inputDock: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 10, paddingVertical: 9, backgroundColor: COLORS.white, marginHorizontal: 10, borderRadius: 27, borderWidth: 1, borderColor: COLORS.border, gap: 5 },
  inputExtra: { width: 34, height: 38, alignItems: "center", justifyContent: "center" },
  inputExtraText: { color: COLORS.pinkDark, fontSize: 25 },
  chatInput: { flex: 1, maxHeight: 110, minHeight: 38, paddingTop: 9, paddingBottom: 8, color: COLORS.text, fontSize: 14 },
  inputMic: { width: 34, height: 38, alignItems: "center", justifyContent: "center" },
  inputMicText: { fontSize: 17 },
  sendButton: { width: 39, height: 39, borderRadius: 20, backgroundColor: COLORS.pink, alignItems: "center", justifyContent: "center" },
  sendDisabled: { backgroundColor: "#E9C5DC" },
  sendButtonText: { color: COLORS.white, fontSize: 19, fontWeight: "800" },
  connectionLine: { height: 25, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  connectionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#B9AEB9" },
  dotOnline: { backgroundColor: "#40B98A" },
  dotError: { backgroundColor: "#E45E76" },
  connectionText: { color: COLORS.muted, fontSize: 10 },
  voiceScreen: { flex: 1, alignItems: "center", paddingHorizontal: 25, paddingTop: 50 },
  voiceHeading: { color: COLORS.text, fontSize: 23, fontWeight: "800", marginBottom: 32 },
  orbOuter: { width: 220, height: 220, borderRadius: 110, backgroundColor: "#F5B9E1", alignItems: "center", justifyContent: "center", borderWidth: 8, borderColor: "#FCE7F6", elevation: 10 },
  orbInner: { width: 184, height: 184, borderRadius: 92, backgroundColor: "#E889CD", alignItems: "center", justifyContent: "center", borderWidth: 5, borderColor: "#B7E9E8" },
  orbSpark: { color: COLORS.white, fontSize: 70 },
  voiceDescription: { color: COLORS.muted, fontSize: 14, marginTop: 24 },
  voiceFeatureRow: { flexDirection: "row", gap: 12, width: "100%", marginTop: 35 },
  voiceFeature: { flex: 1, backgroundColor: COLORS.white, borderRadius: 20, padding: 16, minHeight: 105, borderWidth: 1, borderColor: COLORS.border },
  voiceFeatureIcon: { color: COLORS.pinkDark, fontSize: 24, marginBottom: 9 },
  voiceFeatureTitle: { color: COLORS.text, fontWeight: "700", fontSize: 13 },
  voiceFeatureSub: { color: COLORS.muted, fontSize: 12, marginTop: 3 },
  micButton: { width: 68, height: 68, borderRadius: 34, backgroundColor: COLORS.pinkLight, alignItems: "center", justifyContent: "center", marginTop: 35, borderWidth: 3, borderColor: COLORS.white, elevation: 4 },
  micButtonText: { fontSize: 28 },
  smallNote: { color: COLORS.muted, fontSize: 11, textAlign: "center", marginTop: 15, lineHeight: 17 },
});
