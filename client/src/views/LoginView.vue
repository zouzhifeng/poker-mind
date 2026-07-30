<template>
  <main class="login-page">
    <div class="floating-suit suit-spade" aria-hidden="true">♠</div>
    <div class="floating-suit suit-heart" aria-hidden="true">♥</div>
    <div class="floating-suit suit-club" aria-hidden="true">♣</div>

    <section class="login-shell">
      <div class="poker-visual">
        <div class="visual-copy">
          <div class="visual-brand"><span>♠</span> PokerMind</div>
          <p class="eyebrow">READ THE TABLE</p>
          <h1>记住每一个对手，<br>复盘每一个决定。</h1>
          <p class="visual-description">沉淀牌谱、识别打法，在下一次交锋前准备得更充分。</p>
        </div>

        <div class="poker-table-art" aria-hidden="true">
          <div class="table-line" />
          <div class="card-fan">
            <div class="playing-card card-left black">
              <span>A</span><b>♠</b><small>A♠</small>
            </div>
            <div class="playing-card card-center red">
              <span>K</span><b>♥</b><small>K♥</small>
            </div>
            <div class="playing-card card-right blue">
              <span>Q</span><b>♦</b><small>Q♦</small>
            </div>
          </div>
          <div class="poker-chip chip-one" />
          <div class="poker-chip chip-two" />
          <div class="poker-chip chip-three" />
        </div>
      </div>

      <div class="login-panel">
        <div class="mobile-brand"><span>♠</span> PokerMind</div>
        <div class="login-heading">
          <span class="login-kicker">WELCOME BACK</span>
          <h2>欢迎回来</h2>
          <p>登录你的扑克知识库</p>
        </div>

        <n-form ref="formRef" :model="form" :rules="rules" size="large">
          <n-form-item path="username" label="用户名">
            <n-input v-model:value="form.username" placeholder="请输入用户名" autocomplete="username" />
          </n-form-item>
          <n-form-item path="password" label="密码">
            <n-input
              v-model:value="form.password"
              type="password"
              show-password-on="click"
              placeholder="请输入密码"
              autocomplete="current-password"
              @keyup.enter="handleLogin"
            />
          </n-form-item>
          <n-button class="login-button" type="primary" block :loading="loading" @click="handleLogin">
            登录 PokerMind
          </n-button>
        </n-form>
        <p v-if="error" class="error-message">{{ error }}</p>
        <p class="login-footnote"><span>♣</span> 你的牌谱与对手笔记仅自己可见</p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { NForm, NFormItem, NInput, NButton, useMessage } from 'naive-ui'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const message = useMessage()

const form = ref({ username: '', password: '' })
const loading = ref(false)
const error = ref('')

const rules = {
  username: { required: true, message: '请输入用户名', trigger: 'blur' },
  password: { required: true, message: '请输入密码', trigger: 'blur' },
}

async function handleLogin() {
  if (loading.value) return
  error.value = ''
  loading.value = true
  try {
    await authStore.login(form.value.username, form.value.password)
    message.success('登录成功')
    router.push('/')
  } catch (err: any) {
    error.value = err.response?.data?.error || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  display: grid;
  min-height: 100vh;
  overflow: hidden;
  place-items: center;
  padding: 32px;
  background:
    radial-gradient(circle at 18% 18%, rgba(55, 94, 83, .13), transparent 34rem),
    radial-gradient(circle at 82% 78%, rgba(124, 131, 247, .08), transparent 36rem),
    #0d0e11;
}

.login-page::before {
  content: '';
  position: absolute;
  inset: 0;
  opacity: .12;
  background-image:
    linear-gradient(rgba(255, 255, 255, .035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, .035) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(circle at center, black, transparent 82%);
}

.login-shell {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(100%, 980px);
  min-height: 568px;
  grid-template-columns: 1.25fr .9fr;
  overflow: hidden;
  border: 1px solid var(--color-border-strong);
  border-radius: 18px;
  background: #151619;
  box-shadow: 0 28px 72px rgba(0, 0, 0, .34), inset 0 1px rgba(255, 255, 255, .035);
  animation: loginIn 260ms var(--ease-out) both;
}

.poker-visual {
  position: relative;
  overflow: hidden;
  border-right: 1px solid rgba(255, 255, 255, .09);
  padding: 40px;
  background:
    linear-gradient(155deg, #183a33, #102a26 58%, #13181a);
}

.poker-visual::after {
  content: '';
  position: absolute;
  inset: 0;
  opacity: .1;
  background: repeating-linear-gradient(115deg, transparent 0 14px, rgba(255, 255, 255, .035) 15px 16px);
}

.visual-copy, .poker-table-art { position: relative; z-index: 1; }
.visual-brand, .mobile-brand { display: flex; align-items: center; gap: 9px; font-size: 18px; font-weight: 850; }
.visual-brand span, .mobile-brand span { display: grid; width: 30px; height: 30px; place-items: center; border: 1px solid rgba(255,255,255,.14); border-radius: 8px; background: rgba(255,255,255,.92); color: #153f39; box-shadow: 0 6px 18px rgba(0, 0, 0, .18); }
.eyebrow { margin-top: 54px; color: #79c7af; font-size: 11px; font-weight: 800; letter-spacing: .18em; }
.visual-copy h1 { margin-top: 12px; color: white; font-size: clamp(28px, 3vw, 40px); font-weight: 850; letter-spacing: -.04em; line-height: 1.24; }
.visual-description { max-width: 390px; margin-top: 17px; color: rgba(223, 245, 240, .72); font-size: 14px; line-height: 1.75; }

.poker-table-art {
  position: absolute;
  right: -32px;
  bottom: -108px;
  left: 24px;
  height: 330px;
  border: 13px solid #493326;
  border-radius: 50%;
  background: radial-gradient(circle, #145244, #0d3932 72%);
  box-shadow: inset 0 0 0 3px #276c5d, inset 0 0 36px rgba(0, 0, 0, .34), 0 22px 48px rgba(0, 0, 0, .28);
}

.table-line { position: absolute; inset: 32px; border: 1px solid rgba(137, 237, 204, .22); border-radius: 50%; }
.card-fan { position: absolute; top: 54px; left: 50%; width: 180px; height: 145px; transform: translateX(-50%); }
.playing-card { position: absolute; display: flex; width: 92px; height: 128px; flex-direction: column; border: 1px solid rgba(255, 255, 255, .8); border-radius: 12px; padding: 10px; background: linear-gradient(145deg, #fff, #e8edf5); box-shadow: 0 18px 30px rgba(0, 0, 0, .3); font-family: Georgia, serif; font-size: 18px; font-weight: 800; }
.playing-card b { margin: auto; font-size: 42px; line-height: 1; }
.playing-card small { align-self: flex-end; font-size: 12px; transform: rotate(180deg); }
.playing-card.black { color: #171b25; }.playing-card.red { color: #e64e61; }.playing-card.blue { color: #397dcc; }
.card-left { left: 2px; transform: rotate(-14deg); }.card-center { left: 44px; z-index: 2; transform: translateY(-11px); }.card-right { left: 86px; transform: rotate(14deg); }
.poker-chip { position: absolute; width: 34px; height: 34px; border: 4px dashed white; border-radius: 50%; box-shadow: 0 0 0 4px currentColor, 0 10px 18px rgba(0, 0, 0, .3); }
.chip-one { right: 70px; top: 102px; background: #e65c6b; color: #e65c6b; transform: rotate(18deg); }
.chip-two { right: 48px; top: 132px; background: #527ed6; color: #527ed6; }
.chip-three { left: 62px; top: 145px; background: #242a3c; color: #242a3c; }

.login-panel { display: flex; flex-direction: column; justify-content: center; padding: 50px 44px; background: #151619; }
.mobile-brand { display: none; margin-bottom: 35px; }.mobile-brand span { background: #7c83f7; color: white; }
.login-heading { margin-bottom: 30px; }
.login-kicker { color: #989df9; font-size: 10px; font-weight: 800; letter-spacing: .17em; }
.login-heading h2 { margin-top: 8px; font-size: 27px; font-weight: 850; letter-spacing: -.03em; }
.login-heading p { margin-top: 7px; color: var(--color-text-muted); font-size: 13px; }
.login-button { height: 44px; margin-top: 4px; font-weight: 750; box-shadow: 0 8px 20px rgba(72, 77, 170, .2); }
.error-message { margin-top: 13px; color: #f87171; font-size: 13px; text-align: center; }
.login-footnote { margin-top: 28px; color: var(--color-text-muted); font-size: 11px; text-align: center; }.login-footnote span { color: #69b99f; }
.floating-suit { position: absolute; color: rgba(145, 175, 231, .08); font-family: Georgia, serif; pointer-events: none; }
.suit-spade { top: 5%; right: 5%; font-size: 150px; transform: rotate(13deg); }
.suit-heart { bottom: 0; left: 3%; color: rgba(248, 113, 113, .06); font-size: 120px; transform: rotate(-18deg); }
.suit-club { top: 10%; left: 8%; font-size: 58px; }

@keyframes loginIn {
  from { opacity: 0; transform: translateY(8px) scale(.99); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (max-width: 760px) {
  .login-page { padding: 18px; }
  .login-shell { min-height: 0; grid-template-columns: 1fr; border-radius: 20px; }
  .poker-visual { display: none; }
  .login-panel { padding: 38px 28px; }
  .mobile-brand { display: flex; }
  .login-heading { margin-bottom: 24px; }
}
</style>
