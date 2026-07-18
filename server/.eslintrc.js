module.exports = {
  env: {
    node: true,
    es2021: true,
    jest: true,
  },
  extends: [
    'airbnb-base',
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'script',
  },
  rules: {
    // 允许 console，因为日志系统基于 console
    'no-console': 'off',
    // 允许下划线命名（如 _id）
    'no-underscore-dangle': 'off',
    // 缩进 2 空格
    indent: ['error', 2],
    // 单引号
    quotes: ['error', 'single'],
    // 必须加分号
    semi: ['error', 'always'],
    // 允许使用箭头函数作为回调
    'prefer-arrow-callback': 'error',
    // 最大行长度 120
    'max-len': ['warn', 120],
    // 允许对参数重新赋值（如 Express 中间件）
    'no-param-reassign': ['error', { props: false }],
    // 允许未使用变量，但带 _ 前缀的除外
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    // import 扩展名
    'import/extensions': ['error', 'always', { ignorePackages: true }],
  },
};
