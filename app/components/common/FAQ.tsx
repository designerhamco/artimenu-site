"use client";

import React, { useId, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Minus } from "@/app/components/ui/site-icon";
import { SearchField } from '@/app/components/ui/search-field';

export type FAQCategory = {
  category: string;
  items: {
    question: string;
    answer: React.ReactNode;
  }[];
};

const MAIN_FAQ_DATA: FAQCategory[] = [
  {
    category: "서비스 이용",
    items: [
      {
        question: "제가 가진 기기에서도 메뉴판을 볼 수 있나요?",
        answer: (
          <>
            네. 아티메뉴 메뉴판은 웹 링크로 열리는 방식이라, 인터넷 브라우저를 사용할 수 있는 대부분의 기기에서 확인할 수 있습니다. 모바일, 태블릿, 노트북, PC는 물론이고, 브라우저를 지원하는 스마트 TV나 매장용 디스플레이에서도 사용할 수 있습니다.
          </>
        )
      },
      {
        question: "매장 TV나 큰 화면에는 어떻게 띄우나요?",
        answer: (
          <>
            가장 쉬운 방법은 매장 TV나 모니터에서 메뉴판 링크를 직접 여는 것입니다. 스마트 TV라면 TV 브라우저에서 메뉴판 주소를 열 수 있고, 일반 TV나 모니터라면 노트북, 미니 PC, TV 스틱, 크롬캐스트 같은 기기를 연결해 화면에 띄울 수 있습니다.
          </>
        )
      },
      {
        question: "메뉴판을 만들려면 프로그램을 설치해야 하나요?",
        answer: (
          <>
            아니요. 별도 프로그램 설치 없이 웹에서 사용할 수 있습니다. 메뉴판은 링크로 열리고, 수정은 마이페이지에서 진행합니다. 고객이 보는 화면도 브라우저에서 바로 열 수 있습니다.
          </>
        )
      },
      {
        question: "결제 후 바로 사용할 수 있나요?",
        answer: (
          <>
            결제가 완료되면 메뉴판이 자동 생성되고 마이페이지에서 확인할 수 있습니다. 생성된 메뉴판은 내용을 수정한 뒤 공개 상태로 전환해 사용할 수 있습니다.
          </>
        )
      }
    ]
  }
];

export const DETAILED_FAQ_DATA: FAQCategory[] = [
  {
    category: "이용 환경",
    items: [
      {
        question: "제가 가진 기기에서도 메뉴판을 볼 수 있나요?",
        answer: (
          <>
            아티메뉴 메뉴판은 웹 링크로 열리는 방식이라 인터넷 브라우저를 사용할 수 있는 대부분의 기기에서 확인할 수 있습니다.
          </>
        )
      },
      {
        question: "매장 TV나 큰 화면에는 어떻게 띄우나요?",
        answer: (
          <>
            스마트 TV는 브라우저에서 메뉴판 링크를 열 수 있고, 일반 TV나 모니터는 노트북, 미니 PC, TV 스틱, 크롬캐스트 같은 기기를 연결해 사용할 수 있습니다.
          </>
        )
      },
      {
        question: "프로그램을 설치해야 하나요?",
        answer: (
          <>
            별도 프로그램 설치 없이 웹에서 사용할 수 있습니다. 메뉴판 수정은 마이페이지에서 진행하고, 공개 메뉴판은 링크로 열립니다.
          </>
        )
      },
      {
        question: "TV 여러 대에 띄울 수 있나요?",
        answer: <>네. 디스플레이 구독 하나로 여러 대에 띄울 수 있어요. TV마다 인터넷 앱이나 TV 스틱이 하나씩 필요하고, 주소 끝에 ?page=2처럼 붙이면 TV마다 다른 페이지가 나와요. HDMI 분배기로 나누면 모든 TV에 같은 화면이 나와요.</>
      },
      {
        question: "TV에서 메뉴판 가장자리가 잘려요",
        answer: <>TV의 화면 크기 설정을 ‘원본’이나 ‘화면 맞춤’으로 바꿔 주세요.</>
      },
      {
        question: "전체 화면 버튼이 안 보이거나 눌러도 안 돼요",
        answer: <>키보드의 F11을 눌러 주세요. Mac은 ⌘ + Ctrl + F예요. 끝낼 때는 같은 키를 다시 눌러요.</>
      },
      {
        question: "전체 화면인데 주소창이 계속 보여요",
        answer: <>Mac의 Chrome이라면 위쪽 ‘보기’ 메뉴에서 ‘전체화면에서 툴바 항상 표시’의 체크를 풀어 주세요.</>
      },
      {
        question: "Chrome이 아닌 브라우저로 열어도 되나요?",
        answer: <>네. 웨일 · 엣지 · 사파리에서도 메뉴판은 똑같이 보여요. 메뉴 위치와 전체 화면 방법만 조금 달라요.</>
      },
      {
        question: "화면을 확대하면 메뉴판 디자인도 바뀌나요?",
        answer: <>아니요. 지금 보는 기기에서만 크게 보여요. 저장한 디자인은 그대로예요.</>
      },
      {
        question: "카드 단말기를 꼭 연결해야 하나요?",
        answer: <>아니요. 쓰던 단말기에 금액을 입력해 결제한 뒤 ‘결제했어요’만 누르면 돼요. 금액이 자동으로 넘어가는 연결은 준비하고 있어요.</>
      }
    ]
  },
  {
    category: "메뉴판 생성 / 관리",
    items: [
      {
        question: "결제 후 바로 사용할 수 있나요?",
        answer: (
          <>
            결제가 완료되면 메뉴판이 자동 생성되고 마이페이지에서 확인할 수 있습니다. 내용을 수정한 뒤 공개 상태로 전환해 사용할 수 있습니다.
          </>
        )
      },
      {
        question: "메뉴판을 여러 개 만들 수 있나요?",
        answer: (
          <>
            네. 한 계정에서 여러 메뉴판을 관리할 수 있습니다. 신규 구매 또는 신규 구독 1건당 메뉴판 1개가 제공되며,
            추가 메뉴판이 필요한 경우 별도로 구매할 수 있습니다.
          </>
        )
      },
      {
        question: "정기 결제가 갱신되면 새 메뉴판이 생성되나요?",
        answer: (
          <>
            아니요. 정기 결제 갱신 시에는 기존 메뉴판의 이용기간만 연장되며, 새 메뉴판이 추가로 생성되지 않습니다.
          </>
        )
      },
      {
        question: "30일 무료체험은 어떻게 이용하나요?",
        answer: (
          <>
            베이직·다이닝·디스플레이 월 구독 중 첫 구독에서 결제수단을 등록하면 계정당 최초 1회 30일간 무료로 이용할 수 있습니다.
            첫 결제 예정 시각 전에 해지하면 결제되지 않으며, 중도 해지해도 30일 종료일까지 메뉴판을 이용할 수 있습니다.
          </>
        )
      },
      {
        question: "메뉴판 주소는 나중에 바꿀 수 있나요?",
        answer: (
          <>
            공개 전에는 수정할 수 있지만, 공개 후에는 QR 코드와 공유 링크 유지를 위해 주소 변경이 제한될 수 있습니다.
          </>
        )
      },
      {
        question: "QR 이미지는 받을 수 있나요?",
        answer: (
          <>
            메뉴판이 생성되면 공개 주소에 연결된 QR 이미지를 다운로드할 수 있습니다. 테이블 안내물, 카운터 POP, 포스터 등에 활용할 수 있습니다.
          </>
        )
      }
    ]
  },
  {
    category: "디자인 / 템플릿",
    items: [
      {
        question: "디자인도 직접 바꿀 수 있나요?",
        answer: (
          <>
            템플릿을 기반으로 글자 크기, 글씨체, 배경색 등 일부 디자인 옵션을 조정할 수 있도록 준비하고 있습니다.
          </>
        )
      },
      {
        question: "템플릿은 나중에 변경할 수 있나요?",
        answer: (
          <>
            베이직·다이닝·디스플레이는 같은 서비스의 모든 지원 템플릿으로 추가 요금 없이 교체할 수 있습니다. 업종 제한이나 이용권 전환은 없으며 메뉴와 공개 주소는 유지됩니다. 지원 기능과 배치는 템플릿마다 다를 수 있습니다.
          </>
        )
      }
    ]
  },
  {
    category: "AI 작성 도우미",
    items: [
      {
        question: "AI 작성 도우미는 어떤 기능인가요?",
        answer: (
          <>
            메뉴가 많거나 설명 작성이 막막할 때, 메뉴 설명 작성, 메뉴 자동 정리, 자동 번역을 도와주는 기능입니다.
          </>
        )
      },
      {
        question: "AI 작성 도우미는 어떻게 제공되나요?",
        answer: (
          <>
            계정의 첫 메뉴판 생성이 완료되면 AI 웰컴 크레딧 6개를 계정당 1회 제공합니다. 베이직·다이닝·디스플레이 요금제와 관계없이 동일합니다.
            추가 메뉴판 구매, 재구독, 정기 결제 갱신으로는 웰컴 크레딧이 추가되지 않습니다.
            보유 AI 크레딧은 계정의 모든 메뉴판에서 함께 사용할 수 있고, 부족하면 AI 크레딧을 추가 충전할 수 있습니다.
            AI 설명 작성과 부분 자동 번역은 1 크레딧, AI 메뉴 정리는 3 크레딧, 전체 자동 번역은 3 크레딧을 사용합니다.
          </>
        )
      },
      {
        question: "메뉴판을 추가로 구매하면 AI 크레딧도 제공되나요?",
        answer: (
          <>
            아니요. 웰컴 크레딧은 계정의 첫 메뉴판 생성 완료 시점에만 1회 제공됩니다.
            추가로 필요한 크레딧은 충전해 계정의 모든 메뉴판에서 함께 사용할 수 있습니다.
          </>
        )
      },
      {
        question: "자동 번역은 어떻게 차감되나요?",
        answer: (
          <>
            전체 자동 번역은 실행 시 3 AI 크레딧을 사용합니다. 항목별 부분 자동 번역은 1 AI 크레딧을 사용합니다.
            데이터 양이 많으면 처리 시간이 길어질 수 있습니다.
          </>
        )
      },
      {
        question: "AI가 작성한 문구를 꼭 그대로 써야 하나요?",
        answer: (
          <>
            아니요. 제안된 문구를 참고해 직접 수정할 수 있습니다.
          </>
        )
      }
    ]
  },
  {
    category: "요금 / 결제",
    items: [
      {
        question: "다른 디자인 템플릿으로 바꿀 수 있나요?",
        answer: (
          <>
            서비스별 월요금 하나로 같은 서비스의 기본 디자인과 디자인 템플릿을 모두 사용할 수 있습니다. 템플릿을 교체해도 요금과 구독은 바뀌지 않으며 메뉴와 주소는 유지됩니다. 베이직·다이닝·디스플레이는 각각 요금이 다릅니다.
          </>
        )
      },
      {
        question: "월결제를 해지하면 바로 사용할 수 없나요?",
        answer: (
          <>
            아니요. 해지 신청 후에도 이미 결제된 이용 기간 종료일까지 서비스를 사용할 수 있습니다. 다음 결제일부터 자동 결제가 중단됩니다.
          </>
        )
      },
      {
        question: "30일 무료체험은 템플릿마다 받을 수 있나요?",
        answer: (
          <>
            아니요. 30일 무료체험은 베이직·다이닝·디스플레이 월 구독을 통틀어 계정당 최초 1회만 제공됩니다.
          </>
        )
      },
      {
        question: "이용을 종료하면 메뉴판 데이터는 어떻게 되나요?",
        answer: (
          <>
            이용 기간이 종료되면 메뉴판은 비공개 처리되며, 유료 구독 종료 후에는 90일간 복구 가능 상태로 보관됩니다. 무료체험 종료 또는 결제 실패·미납으로 제한된 경우에는 30일간 복구 가능 상태로 보관될 수 있습니다.
            보관 기간이 종료되면 메뉴판 데이터와 업로드 이미지는 정책에 따라 삭제될 수 있으며, 이후 복구가 어려울 수 있습니다.
            결제 내역, 주문번호, 결제 금액, 결제 상태, 환불 여부, 이용 기간, 약관 동의 기록은 운영, 정산, 법적 대응을 위해 보관될 수 있습니다.
          </>
        )
      }
    ]
  },
  {
    category: "기능 안내",
    items: [
      {
        question: "테이블 오더 기능도 사용할 수 있나요?",
        answer: (
          <>
            베이직과 다이닝의 호출·후불 주문 기능을 준비하고 있습니다. 미리보기에서 담기와 장바구니를 체험할 수 있으며 실제 접수는 매장별 연결 후 사용할 수 있습니다. 선결제는 아직 사용할 수 없습니다.
          </>
        )
      },
      {
        question: "스마트호출이나 테이블별 QR을 사용할 수 있나요?",
        answer: (
          <>
            각 메뉴판의 대표 QR을 다운로드할 수 있습니다. 테이블별 QR과 호출은 매장별 운영 연결을 준비 중이며, 연결 전에는 실제 호출을 접수하지 않습니다.
          </>
        )
      },
      {
        question: "아티메뉴 디스플레이는 무엇인가요?",
        answer: (
          <>
            매장 TV나 모니터에 띄우는 메뉴판이에요. 디스플레이 메뉴판 하나로 TV 여러 대에 서로 다른 페이지를 띄울 수 있고, 주문·호출 없이 화면 전용으로 써요. 첫 30일은 무료예요.
          </>
        )
      }
    ]
  }
];

export const FAQItem = ({ item, isOpen, onToggle, inverted = false }: { item: FAQCategory["items"][number], isOpen: boolean, onToggle: () => void, inverted?: boolean }) => {
  const answerId = useId();
  return (
    <div
      className={`border-b last:border-none ${inverted ? 'border-zinc-700' : 'border-zinc-200'}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? answerId : undefined}
        onClick={onToggle}
        className="site-faq-question group flex w-full items-start justify-between gap-6 px-4 py-6 text-left transition-colors md:items-center"
      >
        <span className={`site-faq-question-title transition-colors ${isOpen ? 'text-primary' : inverted ? 'text-white group-hover:text-white' : 'text-zinc-900 group-hover:text-black'}`}>
          <span className="text-primary mr-2">Q.</span>{item.question}
        </span>
        <div className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center transition-all duration-300 md:mt-0 ${isOpen ? 'rotate-180 text-primary' : inverted ? 'text-zinc-400 group-hover:text-white' : 'text-zinc-400 group-hover:text-zinc-900'}`}>
          {isOpen ? <Minus size={16} /> : <Plus size={16} />}
        </div>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={answerId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className={`pb-8 pt-2 pl-4 md:pl-8 pr-4 md:pr-12 leading-relaxed font-medium text-copy ${inverted ? 'text-zinc-300' : 'text-zinc-600'}`}>
              <div className="flex gap-3">
                 <span className={`font-bold shrink-0 ${inverted ? 'text-white' : 'text-zinc-900'}`}>A.</span>
                 <div>{item.answer}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface FAQProps {
  align?: "center" | "left";
  className?: string;
  id?: string;
  showSupport?: boolean;
  data?: FAQCategory[];
  description?: string;
  homeDark?: boolean;
  title?: string;
}

const FAQ = ({
  align = "center",
  className = "",
  id,
  showSupport = true,
  data = MAIN_FAQ_DATA,
  description,
  homeDark = false,
  title = "자주 묻는 질문",
}: FAQProps) => {
  const [activeTab, setActiveTab] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase("ko-KR");
  const searchResults = useMemo(() => {
    if (!normalizedSearchQuery) {
      return [];
    }

    return data.flatMap((category) => category.items
      .filter((item) => `${category.category} ${item.question}`.toLocaleLowerCase("ko-KR").includes(normalizedSearchQuery))
      .map((item) => ({ ...item, category: category.category })));
  }, [data, normalizedSearchQuery]);

  // When tab changes, reset open index
  const handleTabChange = (index: number) => {
    setActiveTab(index);
    setOpenIndex(0); // Open first item by default when switching tabs
  };

  return (
    <section id={id} className={`relative bg-white py-24 md:py-36 ${className}`}>
      <div className="site-container">
        <div className={homeDark ? "site-dark-cta" : ""}>
          <div className={`${align === "left" ? "text-left" : "text-center"} mb-10`}>
            <h2 className={`type-section-title mb-6 ${homeDark ? 'text-white' : 'text-zinc-900'}`}>
              {title}
            </h2>
            {description ? (
              <p className={`type-body-lg ${homeDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                {description}
              </p>
            ) : null}
          </div>

          {data.length > 1 ? (
            <div className="mb-6 max-w-xl">
              <label htmlFor="faq-search" className="type-label mb-2 block text-zinc-700">
                질문 검색
              </label>
              <SearchField id="faq-search" label="질문 검색" value={searchQuery} onValueChange={value => { setSearchQuery(value); setOpenIndex(null); }} placeholder="예: 무료체험, QR, 디자인" />
            </div>
          ) : null}

          {/* Category Tabs */}
          {data.length > 1 && !normalizedSearchQuery && (
            <div className={`mb-10 flex flex-wrap gap-2 ${align === "left" ? "justify-start" : "justify-center"}`}>
              {data.map((category, idx) => (
                <button
                  key={idx}
                  onClick={() => handleTabChange(idx)}
                  className={`site-filter ${homeDark ? "site-filter-inverse" : ""}`} aria-pressed={activeTab === idx}
                >
                  {category.category}
                </button>
              ))}
            </div>
          )}

          {/* FAQ List */}
          <div className={`site-faq-list w-full ${homeDark ? 'site-faq-list-inverted' : ''} ${showSupport ? 'mb-12' : ''}`}>
            {normalizedSearchQuery ? (
              searchResults.length > 0 ? (
                <div>
                  <p className={`type-body-sm mb-3 px-4 ${homeDark ? "text-zinc-400" : "text-zinc-500"}`}>
                    검색 결과 {searchResults.length}개
                  </p>
                  {searchResults.map((faq, index) => (
                    <div key={`${faq.category}-${faq.question}`}>
                      <p className={`type-caption px-4 pt-5 ${homeDark ? "text-zinc-400" : "text-zinc-600"}`}>{faq.category}</p>
                      <FAQItem
                        item={faq}
                        isOpen={openIndex === index}
                        onToggle={() => setOpenIndex(openIndex === index ? null : index)}
                        inverted={homeDark}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-[320px] flex-col items-center justify-center px-5 text-center">
                  <p className={`type-subsection-title ${homeDark ? "text-white" : "text-zinc-900"}`}>검색 결과가 없습니다</p>
                  <p className={`type-body-sm mt-3 ${homeDark ? "text-zinc-400" : "text-zinc-500"}`}>다른 단어로 검색하거나 AI 상담을 이용해 주세요.</p>
                </div>
              )
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {data[activeTab].items.map((faq, index) => (
                    <FAQItem
                      key={`${activeTab}-${index}`}
                      item={faq}
                      isOpen={openIndex === index}
                      onToggle={() => setOpenIndex(openIndex === index ? null : index)}
                      inverted={homeDark}
                    />
                  ))}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
