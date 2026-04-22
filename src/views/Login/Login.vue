<template>
  <div
    :class="prefixCls"
    class="relative h-[100%] lt-md:px-10px lt-sm:px-10px lt-xl:px-10px lt-xl:px-10px"
  >
    <div class="relative mx-auto h-full flex items-center justify-center p-30px lt-sm:p-10px dark:bg-[var(--login-bg-color)]">
      <Transition appear enter-active-class="animate__animated animate__bounceInRight">
        <div class="w-full max-w-500px">
          <LoginForm class="h-auto p-20px lt-xl:(rounded-3xl light:bg-white)" />
          <RegisterForm class="h-auto p-20px lt-xl:(rounded-3xl light:bg-white)" />
        </div>
      </Transition>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { useDesign } from '@/hooks/web/useDesign'
import { LoginForm, RegisterForm } from './components'

defineOptions({ name: 'Login' })

const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('login')
</script>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-login;

.#{$prefix-cls} {
  overflow: auto;
}
</style>

<style lang="scss">
.dark .login-form {
  .el-divider__text {
    background-color: var(--login-bg-color);
  }

  .el-card {
    background-color: var(--login-bg-color);
  }
}
</style>
