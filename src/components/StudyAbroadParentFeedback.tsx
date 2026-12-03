import React from 'react';
import { motion } from 'motion/react';

interface ParentFeedbackItem {
  parentName: string;
  content: string;
}

const PARENT_FEEDBACKS: ParentFeedbackItem[] = [
  {
    parentName: '台中陳媽媽',
    content:
      '真的很謝謝國際教育發展團隊，當初決定送孩子出國的時候，其實我比孩子還緊張，總覺得他什麼都不會，怎麼可能自己在國外生活！以前孩子大小事都需要我們提醒，出國後慢慢學會自己安排生活，遇到困難也會先想辦法解決。這些改變是我以前沒有想過的，適時放手才能讓孩子真正成長。很慶幸當初有做出這個決定，讓孩子有機會走出舒適圈。',
  },
  {
    parentName: '新竹黃媽媽',
    content:
      '以前叫他講幾句英文都很害羞，明明學了好幾年，就是不敢開口，現在跟國外的朋友聊天，居然可以聊得很開心，有時候還會糾正我的英文發音😂果然實際在國外生活跟坐在教室裡學習，還是有很大的差別！',
  },
  {
    parentName: '高雄林爸爸',
    content:
      '一開始其實很擔心孩子無法適應國外的生活，畢竟他的個性比較內向，面對陌生環境也容易緊張。很感謝國際教育發展團隊在留學規劃上的協助，讓我們做父母的能夠更加安心。現在的孩子變得更有自信，也願意主動分享自己的想法，甚至開始嘗試許多以前不敢做的事情。對我們來說，這些成長遠比成績上的進步更加珍貴。',
  },
];

export default function StudyAbroadParentFeedback() {
  return (
    <section
      aria-labelledby="parent-feedback-heading"
      className="py-16 sm:py-24 bg-[#F7F9FC] border-t border-slate-100 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* 區塊標題與副標題 */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-12 sm:mb-16"
        >
          <h2
            id="parent-feedback-heading"
            className="text-2xl sm:text-3xl md:text-4xl font-black text-[#002B5B] tracking-tight leading-snug mb-4"
          >
            陪伴超過600個家庭，開啟孩子的國際教育之旅
          </h2>
          <div className="w-16 h-1 bg-[#C5A059] rounded-full mx-auto mb-5" />
          <p className="text-base sm:text-lg text-slate-600 font-medium leading-[1.8]">
            從家長的分享中，見證國際教育帶給孩子的成長與改變
          </p>
        </motion.div>

        {/* 三張靜態家長回饋卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {PARENT_FEEDBACKS.map((item, index) => (
            <motion.article
              key={item.parentName}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
              className="bg-white rounded-2xl sm:rounded-3xl p-7 sm:p-8 border border-slate-100 shadow-[0_6px_28px_rgba(0,43,91,0.06)] hover:shadow-[0_12px_36px_rgba(0,43,91,0.1)] transition-shadow duration-300 flex flex-col h-full"
            >
              {/* 家長稱呼與極簡引號裝飾 */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                <h3 className="text-lg sm:text-xl font-bold text-[#002B5B] tracking-tight">
                  {item.parentName}
                </h3>
                <span
                  aria-hidden="true"
                  className="font-serif text-4xl leading-none text-[#C5A059]/40 select-none -mt-2"
                >
                  “
                </span>
              </div>

              {/* 家長心得全文（完整呈現、靠左對齊） */}
              <p className="text-left text-[15px] sm:text-base text-slate-600 leading-[1.85] font-normal flex-1">
                {item.content}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
