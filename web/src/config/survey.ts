/**
 * 사전 설문 8문항 (PRD 부록 A를 그대로 옮김, 모두 필수).
 *
 * 같은 문항에서 같은 선택지를 고른 두 사람에게는 연 라운드에서
 * '두 분 다 이 답을 골랐어요: {label}' 카드와 cardQuestion이 나온다 (3단계).
 * 키는 DB(survey_answers)에 저장되므로 바꾸지 않는다. 선택지를 추가할 때도 기존 키는 유지한다.
 */

export type SurveyOption = {
  key: string;
  label: string;
  /** 공통점 카드 질문 */
  cardQuestion: string;
};

export type SurveyQuestion = {
  key: string;
  title: string;
  options: readonly SurveyOption[];
};

export const SURVEY_QUESTIONS = [
  {
    key: "weekend",
    title: "주말에 더 끌리는 건?",
    options: [
      { key: "home", label: "집에서 푹 쉬기", cardQuestion: "집에서 쉴 때 꼭 하는 일은 뭐예요?" },
      { key: "outdoor", label: "밖에서 몸 움직이기", cardQuestion: "요즘 즐기는 활동은 뭐예요?" },
      { key: "people", label: "사람들 만나기", cardQuestion: "최근 가장 즐거웠던 모임은요?" },
      { key: "explore", label: "새로운 곳 가 보기", cardQuestion: "최근에 발견한 좋은 곳이 있어요?" },
    ],
  },
  {
    key: "travel",
    title: "여행 스타일은?",
    options: [
      { key: "plan", label: "계획을 꼼꼼히", cardQuestion: "여행 계획 세울 때 꼭 챙기는 건 뭐예요?" },
      { key: "spontaneous", label: "즉흥적으로", cardQuestion: "가장 즉흥적으로 떠났던 여행은요?" },
      { key: "food", label: "맛집 위주로", cardQuestion: "여행지에서 먹은 최고의 음식은요?" },
      { key: "view", label: "풍경·사진 위주로", cardQuestion: "가장 기억에 남는 풍경은 어디였어요?" },
    ],
  },
  {
    key: "music",
    title: "자주 듣는 음악은?",
    options: [
      { key: "ballad", label: "발라드·인디", cardQuestion: "요즘 꽂힌 노래 한 곡은요?" },
      { key: "hiphop", label: "힙합·R&B", cardQuestion: "좋아하는 아티스트는 누구예요?" },
      { key: "pop", label: "팝·K-POP", cardQuestion: "노래방에서 꼭 부르는 노래는요?" },
      { key: "band", label: "록·밴드", cardQuestion: "가 보고 싶은 공연이나 페스티벌이 있어요?" },
    ],
  },
  {
    key: "food",
    title: "끌리는 음식은?",
    options: [
      { key: "korean", label: "한식", cardQuestion: "자주 가는 한식 맛집의 최애 메뉴는요?" },
      { key: "western", label: "양식", cardQuestion: "제일 좋아하는 파스타나 피자 메뉴는요?" },
      { key: "asian", label: "일식·중식", cardQuestion: "하나만 고른다면 어떤 메뉴예요?" },
      { key: "dessert", label: "디저트·카페", cardQuestion: "최근에 간 좋은 카페가 있어요?" },
    ],
  },
  {
    key: "contact",
    title: "편한 연락 스타일은?",
    options: [
      { key: "often_short", label: "자주, 짧게", cardQuestion: "하루 중 연락하기 좋은 시간대는 언제예요?" },
      { key: "rare_long", label: "가끔, 길게", cardQuestion: "길게 이야기하기 좋은 주제는 뭐예요?" },
      { key: "call", label: "전화가 편해요", cardQuestion: "통화할 때 주로 무슨 얘기를 해요?" },
      { key: "meet", label: "만나서 얘기하는 게 좋아요", cardQuestion: "편하게 만나기 좋은 장소는 어디예요?" },
    ],
  },
  {
    key: "hobby",
    title: "요즘 빠져 있는 건?",
    options: [
      { key: "exercise", label: "운동", cardQuestion: "요즘 하는 운동 루틴이 있어요?" },
      { key: "content", label: "영상·드라마", cardQuestion: "최근에 정주행한 작품은요?" },
      { key: "growth", label: "공부·자기계발", cardQuestion: "요즘 배우고 있는 게 있어요?" },
      { key: "craft", label: "요리·만들기", cardQuestion: "자신 있게 만들 수 있는 게 뭐예요?" },
    ],
  },
  {
    key: "rhythm",
    title: "나는 어느 쪽?",
    options: [
      { key: "morning", label: "아침형", cardQuestion: "아침 시간에 꼭 하는 일은요?" },
      { key: "night", label: "저녁형", cardQuestion: "밤에 가장 좋아하는 시간 보내기는요?" },
      { key: "flexible", label: "그때그때 달라요", cardQuestion: "요즘 하루 중 가장 좋아하는 시간은 언제예요?" },
    ],
  },
  {
    key: "pet",
    title: "동물은?",
    options: [
      { key: "dog", label: "강아지가 좋아요", cardQuestion: "키우거나 키우고 싶은 강아지 이야기를 들려주세요" },
      { key: "cat", label: "고양이가 좋아요", cardQuestion: "고양이의 어떤 점이 좋아요?" },
      { key: "both", label: "둘 다 좋아요", cardQuestion: "동물과 얽힌 기억나는 일이 있어요?" },
      { key: "none", label: "아직 잘 모르겠어요", cardQuestion: "좋아하는 동물이 있다면 뭐예요?" },
    ],
  },
] as const satisfies readonly SurveyQuestion[];

export type SurveyQuestionKey = (typeof SURVEY_QUESTIONS)[number]["key"];

/** 문항 키에 그 선택지 키가 실제로 있는지 확인한다. */
export function isValidSurveyAnswer(questionKey: string, optionKey: string): boolean {
  const question = SURVEY_QUESTIONS.find((q) => q.key === questionKey);
  return question?.options.some((option) => option.key === optionKey) ?? false;
}
