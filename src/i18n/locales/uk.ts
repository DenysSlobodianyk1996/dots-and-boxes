import type en from './en'

// Typed as the English messages, so a missing or extra key fails type-check (I18N-1)
const uk: typeof en = {
  app: {
    title: 'Крапки й квадрати',
    shortName: 'Крапки й квадрати',
    headerName: 'Крапки й квадрати',
    description: 'Класична гра в крапки й квадрати: проводьте лінії, займайте квадрати.',
  },
  language: {
    current: 'Мова: {name}',
    list: 'Мова',
  },
  theme: {
    light: 'Світла тема',
    dark: 'Темна тема',
  },
  // the setup screen's footer (FT-1, FT-3)
  footer: {
    privacy: 'Конфіденційність',
    contact: 'Зв’язатися',
  },
  // the privacy policy: the in-app screen and the static store page share it (AR-15, PV-1)
  privacy: {
    title: 'Політика конфіденційності',
    updated: 'Оновлено:',
    // the app's version under the date (PV-5)
    version: 'Версія:',
    noDataTitle: 'Жодних персональних даних',
    noData:
      'Застосунок не збирає жодних персональних даних. Він не надсилає дані на сервер, не зберігає їх віддалено і нікому їх не передає.',
    onDeviceTitle: 'Що залишається на вашому пристрої',
    onDevice:
      'Щоб ви могли продовжити пізніше й переглянути минулі ігри, застосунок зберігає поточну гру, останні 20 результатів ігор, мову, тему, режим гри та складність лише на вашому пристрої. Видалення застосунку або очищення його даних стирає їх.',
    noAdsTitle: 'Без реклами, аналітики, облікових записів і дозволів',
    noAds:
      'Застосунок не показує реклами, не використовує аналітики чи відстеження, не потребує облікового запису і не просить дозволів на пристрої.',
    childrenTitle: 'Діти',
    children:
      'Застосунок підходить для дітей. Оскільки він нічого не збирає, він не збирає нічого й від дітей.',
    contactTitle: 'Контакт',
    contactIntro: 'Питання щодо цієї політики чи застосунку:',
    email: 'Ел. пошта:',
    developerTitle: 'Розробник',
    createdBy: 'Створив Денис Слободяник',
    back: 'Назад до гри',
    openGame: 'Відкрити гру',
  },
  setup: {
    title: 'Налаштування',
    player: 'Гравець {number}',
    playerName: 'Ім’я гравця {number}',
    name: 'Ім’я',
    color: 'Колір',
    size: 'Розмір поля',
    sizeHint: 'Від {min} до {max}',
    play: 'Грати',
    back: 'Назад',
    mode: 'Режим гри',
    modeComputer: 'Проти комп’ютера',
    modeTwoPlayers: 'Двоє гравців',
    you: 'Ви',
    opponent: 'Суперник',
    turnRule: 'Правило ходу',
    extraTurn: 'Додатковий хід',
    extraTurnHint: 'Закрили квадрат — ходите ще раз.',
    oneLineEach: 'По одній лінії',
    oneLineEachHint: 'Ходи завжди чергуються, навіть після закритого квадрата.',
    difficulty: 'Складність',
    easy: 'Легко',
    normal: 'Нормально',
    easyHint: 'Комп’ютер обирає випадкову лінію.',
    normalHint: 'Комп’ютер забирає квадрати, коли може, і намагається не віддавати їх вам.',
  },
  colors: {
    coral: 'Кораловий',
    teal: 'Бірюзовий',
    sunflower: 'Соняшниковий',
    sky: 'Небесний',
    lavender: 'Лавандовий',
    leaf: 'Зелений',
    berry: 'Ягідний',
    tangerine: 'Мандариновий',
    taken: 'Цей колір уже зайнятий',
  },
  players: {
    computer: 'Комп’ютер',
  },
  validation: {
    invalid: 'Поле «{field}» заповнено некоректно.',
    maxLength: 'Поле «{field}» може містити не більше {length} символів.',
    computerName: 'Це ім’я належить комп’ютеру',
    differentNames: 'Імена гравців мають відрізнятися',
  },
  game: {
    hintFirstLine: 'Оберіть будь-яку точку, щоб почати першу лінію.',
    hintSelected:
      'Оберіть підсвічену сусідню точку, щоб провести лінію. Щоб скасувати, оберіть вибрану точку ще раз.',
    hintStart: 'Оберіть підсвічену точку, з якої почнеться лінія.',
    // after a person claims a square they draw again (TR-1, END-8)
    hintDrawAgainYou: 'Ви зайняли квадрат — ходіть ще раз.',
    hintDrawAgain: '{name}: квадрат ваш — ходіть ще раз.',
    dotLabel: 'Точка: рядок {row}, стовпець {col}',
  },
  status: {
    turn: 'Хід',
    yourTurn: 'Ваш хід',
    thinking: 'Думає…',
    computerDrew: 'Комп’ютер провів лінію',
    computerClaimedOne: 'Комп’ютер провів лінію і зайняв квадрат',
    computerClaimedTwo: 'Комп’ютер провів лінію і зайняв два квадрати',
    // between two lines of its run, after a claim (ET-29)
    computerMovesAgainOne: 'Комп’ютер зайняв квадрат і ходить ще раз',
    computerMovesAgainTwo: 'Комп’ютер зайняв два квадрати і ходить ще раз',
    score: 'Рахунок',
    stop: 'Зупинити',
    stopTitle: 'Зупинити гру?',
    stopText: 'Переможе той, у кого зараз більше квадратів.',
    cancel: 'Скасувати',
    stopGame: 'Зупинити гру',
  },
  result: {
    title: 'Результат',
    wins: 'Перемагає {name}',
    youWon: 'Ви перемогли!',
    computerWon: 'Комп’ютер переміг',
    draw: 'Нічия',
    completed: 'Усі квадрати заповнено.',
    stopped: 'Гру зупинено.',
    score: 'Рахунок',
    settings: 'Налаштування',
    rematch: 'Реванш',
  },
  welcome: {
    title: 'Вітаємо у грі «{name}»',
    goal: 'Перемагає той, у кого більше квадратів, коли поле заповниться.',
    start: 'Почати',
    googlePlay: 'Доступно в Google Play',
    home: 'Головна',
    captions: {
      drawLine: 'Торкніться двох сусідніх крапок, щоб провести лінію.',
      startFromLine: 'Гравці ходять по черзі. Нова лінія починається від крапки, що вже має лінію.',
      claimSquare: 'Проведіть четверту сторону квадрата, і він ваш.',
      turnPasses:
        'Закрили квадрат — залежно від правила ходу, можете ходити ще раз. Інакше хід переходить.',
      keepGoing: 'Грайте, доки всі квадрати не матимуть власника.',
      mostSquaresWins: 'Поле заповнене: перемагає той, у кого більше квадратів!',
    },
  },
  rules: {
    title: 'Як грати',
    open: 'Правила',
    close: 'Закрити правила',
  },
  history: {
    title: 'Історія',
    subtitle: 'Зберігаються останні {count} ігор.',
    empty: 'Тут з’являться завершені ігри.',
    draw: 'Нічия',
    stopped: 'Зупинено',
    vsComputer: 'проти комп’ютера · {difficulty}',
    size: '{size} × {size}',
  },
}

export default uk
