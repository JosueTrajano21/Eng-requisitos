import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Plugin interno de qualidade para garantir que todo caso de teste contenha
 * pelo menos uma asserção explícita (assert.* ou expect.*).
 */
const testQualityPlugin = {
  rules: {
    'require-test-assertion': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Exige ao menos uma asserção em cada bloco test() ou it().',
        },
        schema: [],
      },
      create(context) {
        const testStack = [];

        function isTestCall(node) {
          if (node.callee.type === 'Identifier') {
            return node.callee.name === 'test' || node.callee.name === 'it';
          }
          if (
            node.callee.type === 'MemberExpression' &&
            node.callee.object.type === 'Identifier'
          ) {
            return node.callee.object.name === 'test' || node.callee.object.name === 'it';
          }
          return false;
        }

        function isAssertionCall(node) {
          if (node.callee.type === 'Identifier') {
            return node.callee.name === 'assert' || node.callee.name === 'expect';
          }
          if (
            node.callee.type === 'MemberExpression' &&
            node.callee.object.type === 'Identifier'
          ) {
            return node.callee.object.name === 'assert' || node.callee.object.name === 'expect';
          }
          return false;
        }

        return {
          CallExpression(node) {
            if (isTestCall(node)) {
              const hasCallback = node.arguments.some(
                (arg) =>
                  arg.type === 'ArrowFunctionExpression' || arg.type === 'FunctionExpression',
              );
              if (hasCallback) {
                testStack.push({ node, hasAssertion: false });
              }
              return;
            }

            if (testStack.length > 0 && isAssertionCall(node)) {
              for (const frame of testStack) {
                frame.hasAssertion = true;
              }
            }
          },
          'CallExpression:exit'(node) {
            const current = testStack[testStack.length - 1];
            if (current && current.node === node) {
              testStack.pop();
              if (!current.hasAssertion) {
                context.report({
                  node,
                  message: 'Cada teste deve conter ao menos uma asserção (assert ou expect).',
                });
              }
            }
          },
        };
      },
    },
  },
};

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'tests/non-functional/load.js', 'docs/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts', 'vite.config.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Isolamento da camada de domínio e utilitários (RNF06)
  {
    files: ['src/domain/**/*.ts', 'src/utils/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'express',
              message: 'Domínio e utilitários devem permanecer independentes de Express.',
            },
            {
              name: 'react',
              message: 'Domínio e utilitários devem permanecer independentes de React.',
            },
            {
              name: 'react-dom',
              message: 'Domínio e utilitários devem permanecer independentes de React DOM.',
            },
            {
              name: 'node:sqlite',
              message: 'Domínio e utilitários não devem depender do banco de dados.',
            },
          ],
          patterns: [
            {
              group: ['../server/*', '../../server/*', '../client/*', '../../client/*'],
              message: 'Domínio e utilitários não podem importar módulos de server ou client.',
            },
          ],
        },
      ],
    },
  },
  // Isolamento da camada cliente (Front-end não importa código do Back-end)
  {
    files: ['src/client/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'express', message: 'Front-end não pode importar Express.' },
            { name: 'cors', message: 'Front-end não pode importar CORS do servidor.' },
            { name: 'node:sqlite', message: 'Front-end não pode acessar SQLite diretamente.' },
          ],
          patterns: [
            {
              group: ['../server/*', '../../server/*'],
              message: 'Front-end deve se comunicar com o servidor apenas via API HTTP.',
            },
          ],
        },
      ],
    },
  },
  // Isolamento da camada servidor (Back-end não importa componentes React)
  {
    files: ['src/server/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'Back-end não pode importar React.' },
            { name: 'react-dom', message: 'Back-end não pode importar React DOM.' },
          ],
          patterns: [
            {
              group: ['../client/*', '../../client/*'],
              message: 'Back-end não pode importar módulos da interface.',
            },
          ],
        },
      ],
    },
  },
  // Qualidade dos testes: proíbe .skip, .only e testes sem asserção
  {
    files: ['tests/**/*.test.ts'],
    plugins: {
      quality: testQualityPlugin,
    },
    rules: {
      'quality/require-test-assertion': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.type='MemberExpression'][callee.object.name=/^(test|it|describe)$/][callee.property.name='skip']",
          message: 'Não é permitido manter testes ignorados com .skip.',
        },
        {
          selector:
            "CallExpression[callee.type='MemberExpression'][callee.object.name=/^(test|it|describe)$/][callee.property.name='only']",
          message: 'Não é permitido deixar testes focados com .only.',
        },
      ],
    },
  },
);
