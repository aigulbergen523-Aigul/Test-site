import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const GROUPS = ["ИС-201", "ИС-202", "ИС-203", "ИС-204", "ИС-205", "ИС-206"];
const SUBJECT_NAME = "Программное обеспечение";

const TOPICS = [
  "Основы программирования",
  "Алгоритмы и сложность",
  "Типы данных",
  "Условные операторы и циклы",
  "Функции и процедуры",
  "Массивы и коллекции",
  "Строки и обработка текста",
  "Объектно-ориентированное программирование",
  "Классы и объекты",
  "Наследование и полиморфизм",
  "Инкапсуляция и абстракция",
  "Интерфейсы и абстрактные классы",
  "Обработка исключений",
  "Файловый ввод-вывод",
  "Структуры данных: стек и очередь",
  "Структуры данных: список, дерево, граф",
  "Рекурсия",
  "Сортировка и поиск",
  "Основы баз данных",
  "Реляционные СУБД",
  "SQL: SELECT, INSERT, UPDATE, DELETE",
  "JOIN и нормализация",
  "Проектирование БД",
  "Основы веб-разработки",
  "HTML и CSS",
  "JavaScript основы",
  "DOM и события",
  "HTTP и REST API",
  "Клиент-серверная архитектура",
  "Git и системы контроля версий",
  "Тестирование ПО",
  "Жизненный цикл разработки ПО",
  "Требования и спецификации",
  "UML и моделирование",
  "Паттерны проектирования",
  "Безопасность приложений",
  "Сети и протоколы",
  "Операционные системы",
  "Документирование кода",
  "Качество и сопровождение ПО",
];

const QUESTION_TEMPLATES: { q: string; correct: string; wrong: string[] }[] = [
  { q: "Что такое переменная?", correct: "Именованная область памяти для хранения данных", wrong: ["Тип цикла", "Оператор сравнения", "Ключевое слово класса"] },
  { q: "Что такое SQL?", correct: "Structured Query Language", wrong: ["Simple Query Logic", "System Quality Level", "Software Query Link"] },
  { q: "Какой тип данных хранит true/false?", correct: "boolean", wrong: ["string", "int", "float"] },
  { q: "Что делает оператор if?", correct: "Выполняет код при истинном условии", wrong: ["Создаёт цикл", "Объявляет переменную", "Завершает программу"] },
  { q: "Что такое ООП?", correct: "Объектно-ориентированное программирование", wrong: ["Операционная обработка процессов", "Оптимизация объектов памяти", "Онлайн-обработка пакетов"] },
  { q: "Что такое наследование?", correct: "Передача свойств и методов от родителя к потомку", wrong: ["Копирование файлов", "Удаление объектов", "Сортировка массива"] },
  { q: "Что такое полиморфизм?", correct: "Способность объектов иметь разные формы поведения", wrong: ["Шифрование данных", "Сжатие файлов", "Параллельный запуск потоков"] },
  { q: "Что такое инкапсуляция?", correct: "Сокрытие внутренней реализации объекта", wrong: ["Удаление дубликатов", "Слияние таблиц", "Компиляция кода"] },
  { q: "Что такое Git?", correct: "Система контроля версий", wrong: ["Язык программирования", "База данных", "Веб-сервер"] },
  { q: "Что такое REST API?", correct: "Архитектурный стиль взаимодействия через HTTP", wrong: ["Язык разметки", "Операционная система", "Графический редактор"] },
  { q: "Что такое HTML?", correct: "Язык разметки гипертекста", wrong: ["Язык стилей", "СУБД", "Протокол маршрутизации"] },
  { q: "Что такое CSS?", correct: "Каскадные таблицы стилей", wrong: ["Серверный язык", "Система логирования", "Формат сериализации"] },
  { q: "Что такое DOM?", correct: "Объектная модель документа", wrong: ["Драйвер операционной системы", "Метод шифрования", "Тип базы данных"] },
  { q: "Что такое HTTP?", correct: "Протокол передачи гипертекста", wrong: ["Язык программирования", "Формат изображения", "СУБД"] },
  { q: "Что такое первичный ключ в БД?", correct: "Уникальный идентификатор записи", wrong: ["Пароль администратора", "Индекс сортировки", "Внешний файл"] },
  { q: "Что делает SELECT в SQL?", correct: "Выбирает данные из таблицы", wrong: ["Удаляет таблицу", "Создаёт пользователя", "Останавливает сервер"] },
  { q: "Что такое JOIN?", correct: "Объединение данных из нескольких таблиц", wrong: ["Удаление строк", "Создание индекса", "Резервное копирование"] },
  { q: "Что такое нормализация БД?", correct: "Устранение избыточности данных", wrong: ["Ускорение CPU", "Шифрование диска", "Сжатие изображений"] },
  { q: "Что такое стек (stack)?", correct: "Структура LIFO", wrong: ["Структура FIFO", "Дерево поиска", "Хеш-таблица без коллизий"] },
  { q: "Что такое очередь (queue)?", correct: "Структура FIFO", wrong: ["Структура LIFO", "Граф без рёбер", "Бинарное дерево"] },
  { q: "Сложность линейного поиска?", correct: "O(n)", wrong: ["O(1)", "O(log n)", "O(n log n)"] },
  { q: "Сложность бинарного поиска?", correct: "O(log n)", wrong: ["O(n)", "O(1)", "O(n²)"] },
  { q: "Что такое рекурсия?", correct: "Вызов функцией самой себя", wrong: ["Параллельный цикл", "Удаление переменной", "Сжатие массива"] },
  { q: "Что такое try/catch?", correct: "Обработка исключений", wrong: ["Создание потоков", "Сортировка файлов", "Компиляция модуля"] },
  { q: "Что такое unit-тест?", correct: "Тест отдельной единицы кода", wrong: ["Тест всей сети", "Тест дизайна", "Тест железа"] },
];

function buildQuestions(count: number) {
  const items: { text: string; answers: { text: string; isCorrect: boolean }[] }[] = [];
  for (let i = 0; i < count; i++) {
    const t = QUESTION_TEMPLATES[i % QUESTION_TEMPLATES.length];
    const suffix = i >= QUESTION_TEMPLATES.length ? ` (вариант ${Math.floor(i / QUESTION_TEMPLATES.length) + 1})` : "";
    items.push({
      text: `${t.q}${suffix}`,
      answers: [
        { text: t.correct, isCorrect: true },
        ...t.wrong.map((w) => ({ text: w, isCorrect: false })),
      ],
    });
  }
  return items;
}

async function main() {
  await prisma.testAnswer.deleteMany();
  await prisma.testResult.deleteMany();
  await prisma.testSession.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.question.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.student.deleteMany();
  await prisma.group.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.admin.deleteMany();

  const groups = await Promise.all(
    GROUPS.map((name) => prisma.group.create({ data: { name } }))
  );

  const subject = await prisma.subject.create({ data: { name: SUBJECT_NAME } });

  const topics = await Promise.all(
    TOPICS.map((name) =>
      prisma.topic.create({ data: { name, subjectId: subject.id } })
    )
  );

  const questions = buildQuestions(100);
  for (let i = 0; i < questions.length; i++) {
    const topic = topics[i % topics.length];
    const q = questions[i];
    await prisma.question.create({
      data: {
        text: q.text,
        topicId: topic.id,
        subjectId: subject.id,
        answers: { create: q.answers },
      },
    });
  }

  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.admin.create({
    data: { email: "admin@college.kz", passwordHash },
  });

  console.log("Seed OK:", { groups: groups.length, topics: topics.length, questions: 100 });
  console.log("Admin: admin@college.kz / admin123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
