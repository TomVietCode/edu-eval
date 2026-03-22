import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

const students = [
  { stt: 1, moeId: "1012345001", fullName: "Nguyễn Văn An", dob: "15/03/2017" },
  { stt: 2, moeId: "1012345002", fullName: "Trần Thị Bích", dob: "22/07/2017" },
  { stt: 3, moeId: "1012345003", fullName: "Lê Hoàng Cường", dob: "08/01/2017" },
  { stt: 4, moeId: "1012345004", fullName: "Phạm Minh Đức", dob: "30/11/2016" },
  { stt: 5, moeId: "1012345005", fullName: "Hoàng Thị Hà", dob: "14/05/2017" },
  { stt: 6, moeId: "1012345006", fullName: "Võ Quang Khải", dob: "19/09/2017" },
  { stt: 7, moeId: "1012345007", fullName: "Đặng Thùy Linh", dob: "03/02/2017" },
  { stt: 8, moeId: "1012345008", fullName: "Bùi Thanh Nam", dob: "27/06/2016" },
  { stt: 9, moeId: "1012345009", fullName: "Ngô Phương Oanh", dob: "11/12/2017" },
  { stt: 10, moeId: "1012345010", fullName: "Đỗ Tuấn Phong", dob: "05/08/2017" },
];

const SUBJECTS = [
  "Tiếng Việt",
  "Toán",
  "Đạo đức",
  "Tự nhiên và Xã hội",
  "Nghệ thuật (Âm nhạc)",
  "Nghệ thuật (Mĩ thuật)",
  "Hoạt động trải nghiệm",
  "Giáo dục thể chất",
];

const LEVELS = ["GOOD", "COMPLETED", "NOT_COMPLETED"] as const;
const CATEGORIES = [
  "SUBJECT_ACTIVITY",
  "GENERAL_COMPETENCY",
  "SPECIFIC_COMPETENCY",
  "MAIN_QUALITIES",
] as const;

type Level = (typeof LEVELS)[number];
type Category = (typeof CATEGORIES)[number];

// Vietnamese assessment comments organized by subject -> level -> category
const commentTemplates: Record<
  string,
  Record<Level, Record<Category, string[]>>
> = {
  "Tiếng Việt": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em đọc diễn cảm, hiểu nội dung bài đọc rất tốt, viết chữ đẹp và đúng chính tả.",
        "Em có khả năng kể chuyện sinh động, trả lời câu hỏi đầy đủ và chính xác.",
        "Em viết văn mạch lạc, sáng tạo, sử dụng từ ngữ phong phú và hay.",
      ],
      GENERAL_COMPETENCY: [
        "Em tự giác học bài, chủ động tìm hiểu kiến thức và hợp tác tốt với bạn bè.",
        "Em giao tiếp tự tin, biết lắng nghe và chia sẻ ý kiến với các bạn trong nhóm.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có năng lực ngôn ngữ tốt, biết sử dụng từ ngữ chính xác và phù hợp.",
        "Em đọc hiểu tốt các loại văn bản, biết tóm tắt nội dung chính rõ ràng.",
      ],
      MAIN_QUALITIES: [
        "Em chăm chỉ học tập, trung thực trong kiểm tra và có trách nhiệm với bài vở.",
        "Em yêu thích môn học, luôn cố gắng hoàn thành bài tập đúng hạn.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em đọc tương đối trôi chảy, hiểu được nội dung chính của bài đọc.",
        "Em viết được bài văn đủ ý, cần chú ý hơn về chính tả và dùng từ.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác với bạn khi làm việc nhóm, cần chủ động hơn trong giao tiếp.",
        "Em có ý thức tự học, cần rèn thêm kỹ năng trình bày ý kiến trước lớp.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em nắm được kiến thức cơ bản về tiếng Việt, cần luyện thêm kỹ năng viết.",
        "Em hiểu nội dung bài đọc ở mức cơ bản, cần rèn luyện đọc diễn cảm.",
      ],
      MAIN_QUALITIES: [
        "Em có ý thức học tập, cần cố gắng chăm chỉ hơn để hoàn thành bài tập.",
        "Em ngoan ngoãn, trung thực, cần tích cực hơn trong các hoạt động học tập.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần luyện đọc thêm ở nhà, chú ý phát âm rõ ràng và hiểu nội dung bài.",
        "Em cần rèn thêm kỹ năng viết chính tả và viết câu hoàn chỉnh.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần mạnh dạn hơn trong giao tiếp, tích cực tham gia hoạt động nhóm.",
        "Em cần rèn kỹ năng lắng nghe và hợp tác với bạn bè trong học tập.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần ôn lại kiến thức cơ bản, luyện đọc và viết thường xuyên hơn.",
        "Em chưa nắm vững kỹ năng đọc hiểu, cần được hỗ trợ thêm từ thầy cô.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ hơn, hoàn thành bài tập đầy đủ và đúng hạn.",
        "Em cần có trách nhiệm hơn với việc học, cố gắng tự giác làm bài.",
      ],
    },
  },
  Toán: {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em tính toán nhanh, chính xác, giải bài toán có lời văn rất tốt.",
        "Em nắm vững các phép tính, biết vận dụng linh hoạt vào bài tập thực tế.",
        "Em có tư duy toán học tốt, thường xuyên tìm ra nhiều cách giải khác nhau.",
      ],
      GENERAL_COMPETENCY: [
        "Em tự giác làm bài, biết kiểm tra kết quả và hợp tác tốt khi học nhóm.",
        "Em mạnh dạn trình bày cách giải trước lớp, biết giúp đỡ bạn bè học tập.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có năng lực tư duy và lập luận toán học tốt, giải quyết vấn đề sáng tạo.",
        "Em biết mô hình hóa các tình huống thực tế bằng toán học rất chính xác.",
      ],
      MAIN_QUALITIES: [
        "Em chăm chỉ luyện tập, kiên nhẫn khi giải bài khó và trung thực trong kiểm tra.",
        "Em có tinh thần trách nhiệm cao, luôn hoàn thành bài tập đầy đủ.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em thực hiện được các phép tính cơ bản, cần cẩn thận hơn khi tính toán.",
        "Em giải được bài toán có lời văn đơn giản, cần rèn thêm dạng bài nâng cao.",
      ],
      GENERAL_COMPETENCY: [
        "Em có ý thức làm bài, cần chủ động hơn khi trao đổi với bạn trong nhóm.",
        "Em biết trình bày bài giải, cần rèn thêm kỹ năng diễn đạt rõ ràng.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em nắm được kiến thức toán cơ bản, cần luyện thêm kỹ năng giải toán có lời văn.",
        "Em biết sử dụng các công cụ toán học đơn giản, cần rèn tư duy logic.",
      ],
      MAIN_QUALITIES: [
        "Em có ý thức học tập, cần kiên nhẫn hơn khi gặp bài toán khó.",
        "Em trung thực trong học tập, cần cố gắng chăm chỉ luyện tập thêm ở nhà.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần ôn lại bảng cửu chương và luyện các phép tính cơ bản hàng ngày.",
        "Em chưa nắm vững cách giải bài toán có lời văn, cần được hướng dẫn thêm.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần tích cực tham gia hoạt động nhóm, mạnh dạn hỏi khi chưa hiểu bài.",
        "Em cần rèn kỹ năng trình bày bài giải và kiểm tra lại kết quả.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần được hỗ trợ thêm về tư duy toán học, luyện tập thường xuyên hơn.",
        "Em chưa nắm được các phép tính cơ bản, cần ôn luyện mỗi ngày.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ làm bài tập, không nản khi gặp bài khó.",
        "Em cần có trách nhiệm hơn với bài vở, hoàn thành bài tập đúng hạn.",
      ],
    },
  },
  "Đạo đức": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em hiểu rõ các chuẩn mực đạo đức, biết vận dụng vào cuộc sống hằng ngày.",
        "Em tích cực tham gia các hoạt động học tập, biết nhận xét hành vi đúng sai.",
      ],
      GENERAL_COMPETENCY: [
        "Em giao tiếp lịch sự, biết lắng nghe và tôn trọng ý kiến của người khác.",
        "Em hợp tác tốt với bạn bè, biết chia sẻ và giúp đỡ mọi người xung quanh.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có khả năng điều chỉnh hành vi tốt, biết tự đánh giá bản thân.",
        "Em nhận biết và thực hiện tốt các quy tắc ứng xử trong trường học.",
      ],
      MAIN_QUALITIES: [
        "Em lễ phép, nhân hậu, biết yêu thương và quan tâm đến mọi người.",
        "Em trung thực, có trách nhiệm, luôn gương mẫu trong lớp học.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em nắm được các bài học đạo đức cơ bản, cần vận dụng nhiều hơn vào thực tế.",
        "Em tham gia học tập đầy đủ, cần mạnh dạn hơn khi phát biểu ý kiến.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết giao tiếp với thầy cô và bạn bè, cần rèn thêm kỹ năng hợp tác.",
        "Em có ý thức tự quản lý bản thân, cần chủ động hơn trong hoạt động nhóm.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em hiểu được các quy tắc ứng xử cơ bản, cần thực hành thường xuyên hơn.",
        "Em biết phân biệt đúng sai ở mức cơ bản, cần rèn kỹ năng tự đánh giá.",
      ],
      MAIN_QUALITIES: [
        "Em ngoan ngoãn, lễ phép, cần tích cực hơn trong việc giúp đỡ bạn bè.",
        "Em có ý thức trung thực, cần rèn thêm tính chăm chỉ và trách nhiệm.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần chú ý lắng nghe bài học, tập nhận biết các hành vi đúng đắn.",
        "Em chưa nắm được nội dung bài học, cần được nhắc nhở và hướng dẫn thêm.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần rèn kỹ năng giao tiếp lịch sự, biết lắng nghe khi người khác nói.",
        "Em cần tập hợp tác với bạn bè, tham gia tích cực vào hoạt động nhóm.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần được hướng dẫn thêm về các quy tắc ứng xử trong trường học.",
        "Em chưa biết tự đánh giá hành vi, cần sự hỗ trợ từ thầy cô và gia đình.",
      ],
      MAIN_QUALITIES: [
        "Em cần rèn tính trung thực và có trách nhiệm hơn trong học tập.",
        "Em cần biết quan tâm, giúp đỡ bạn bè và lễ phép hơn với thầy cô.",
      ],
    },
  },
  "Tự nhiên và Xã hội": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em nắm vững kiến thức về tự nhiên và xã hội, biết liên hệ thực tế sinh động.",
        "Em tích cực quan sát, tìm hiểu các hiện tượng tự nhiên và trình bày rõ ràng.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác trong học nhóm, chủ động tìm kiếm thông tin và chia sẻ.",
        "Em giao tiếp tự tin, biết trình bày kết quả quan sát trước lớp.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có khả năng nhận thức khoa học tốt, biết quan sát và mô tả chính xác.",
        "Em biết tìm hiểu môi trường xung quanh và đề xuất cách bảo vệ thiên nhiên.",
      ],
      MAIN_QUALITIES: [
        "Em yêu thiên nhiên, có ý thức bảo vệ môi trường và chăm chỉ học tập.",
        "Em trung thực khi báo cáo kết quả quan sát, có trách nhiệm với nhiệm vụ.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em nắm được kiến thức cơ bản, cần tích cực hơn trong các hoạt động quan sát.",
        "Em hiểu bài ở mức cơ bản, cần liên hệ nhiều hơn với thực tế cuộc sống.",
      ],
      GENERAL_COMPETENCY: [
        "Em tham gia hoạt động nhóm đầy đủ, cần chủ động hơn khi chia sẻ ý kiến.",
        "Em biết hợp tác với bạn, cần rèn kỹ năng trình bày kết quả học tập.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em biết quan sát các sự vật hiện tượng đơn giản, cần rèn kỹ năng mô tả.",
        "Em nhận biết được một số hiện tượng tự nhiên, cần tìm hiểu sâu hơn.",
      ],
      MAIN_QUALITIES: [
        "Em có ý thức bảo vệ môi trường, cần chăm chỉ hơn trong học tập.",
        "Em ngoan ngoãn, cần tích cực hơn khi tham gia các hoạt động trải nghiệm.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần chú ý lắng nghe bài giảng, tập quan sát các sự vật xung quanh.",
        "Em chưa nắm được kiến thức cơ bản, cần ôn tập và được hỗ trợ thêm.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần tích cực tham gia hoạt động nhóm, mạnh dạn hỏi khi chưa hiểu.",
        "Em cần rèn kỹ năng giao tiếp, biết trình bày suy nghĩ của mình.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần rèn kỹ năng quan sát và nhận biết các hiện tượng tự nhiên.",
        "Em cần được hướng dẫn thêm cách tìm hiểu môi trường xung quanh.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ học bài và có trách nhiệm hơn với nhiệm vụ được giao.",
        "Em cần có ý thức bảo vệ thiên nhiên, giữ gìn vệ sinh môi trường.",
      ],
    },
  },
  "Nghệ thuật (Âm nhạc)": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em hát đúng giai điệu, biết vận động theo nhạc và thể hiện cảm xúc tốt.",
        "Em có năng khiếu âm nhạc, tích cực tham gia biểu diễn và các hoạt động ca hát.",
      ],
      GENERAL_COMPETENCY: [
        "Em tự tin biểu diễn trước lớp, biết hợp tác tốt khi hát nhóm.",
        "Em chủ động tìm hiểu các bài hát mới, biết chia sẻ cảm nhận âm nhạc.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có khả năng cảm thụ âm nhạc tốt, biết phân biệt nhịp điệu và giai điệu.",
        "Em thể hiện được cảm xúc qua giọng hát, biết sử dụng nhạc cụ gõ đơn giản.",
      ],
      MAIN_QUALITIES: [
        "Em yêu thích âm nhạc, chăm chỉ luyện hát và có tinh thần trách nhiệm cao.",
        "Em nhân hậu, biết trân trọng các tác phẩm âm nhạc và nghệ sĩ.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em hát được các bài hát trong chương trình, cần luyện thêm về nhịp và giai điệu.",
        "Em tham gia các hoạt động âm nhạc đầy đủ, cần tự tin hơn khi biểu diễn.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác khi hát nhóm, cần mạnh dạn hơn trong giao tiếp.",
        "Em có ý thức tham gia học tập, cần chủ động hơn khi thực hành.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em nghe và nhận biết được giai điệu bài hát, cần rèn kỹ năng hát đúng nhịp.",
        "Em biết vận động cơ bản theo nhạc, cần rèn thêm khả năng cảm thụ âm nhạc.",
      ],
      MAIN_QUALITIES: [
        "Em ngoan ngoãn, có ý thức học tập, cần chăm chỉ luyện hát hơn.",
        "Em có tinh thần trách nhiệm, cần yêu thích và trân trọng âm nhạc hơn.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần luyện hát thường xuyên hơn, chú ý lắng nghe giai điệu bài hát.",
        "Em chưa thuộc các bài hát trong chương trình, cần ôn tập và luyện tập thêm.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần mạnh dạn tham gia các hoạt động ca hát cùng các bạn.",
        "Em cần rèn kỹ năng hợp tác khi tham gia hát nhóm và biểu diễn.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần rèn kỹ năng nghe nhạc và hát đúng giai điệu, nhịp điệu.",
        "Em cần được hỗ trợ thêm về khả năng cảm thụ và thực hành âm nhạc.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ luyện tập, có trách nhiệm hơn với bài học âm nhạc.",
        "Em cần có thái độ tích cực hơn khi tham gia các hoạt động âm nhạc.",
      ],
    },
  },
  "Nghệ thuật (Mĩ thuật)": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em vẽ đẹp, sáng tạo, biết phối màu hài hòa và thể hiện ý tưởng rõ ràng.",
        "Em tích cực tham gia các hoạt động mĩ thuật, có nhiều sản phẩm đẹp và sáng tạo.",
      ],
      GENERAL_COMPETENCY: [
        "Em tự tin trình bày ý tưởng sáng tạo, biết hợp tác tốt trong hoạt động nhóm.",
        "Em chủ động tìm tòi, sáng tạo và biết chia sẻ kinh nghiệm với bạn bè.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có khả năng quan sát và thể hiện sự vật bằng hình ảnh rất tốt.",
        "Em biết sử dụng nhiều chất liệu khác nhau để tạo ra sản phẩm mĩ thuật đẹp.",
      ],
      MAIN_QUALITIES: [
        "Em chăm chỉ sáng tạo, yêu cái đẹp và có trách nhiệm với sản phẩm của mình.",
        "Em trung thực, nhân hậu, biết trân trọng các tác phẩm nghệ thuật.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em hoàn thành được sản phẩm mĩ thuật, cần sáng tạo và phối màu đẹp hơn.",
        "Em vẽ được theo yêu cầu cơ bản, cần rèn thêm kỹ năng thể hiện chi tiết.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác khi làm sản phẩm nhóm, cần tự tin hơn khi trình bày.",
        "Em có ý thức tham gia học tập, cần chủ động hơn trong sáng tạo.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em nắm được kỹ năng vẽ cơ bản, cần rèn luyện thêm khả năng quan sát.",
        "Em biết sử dụng màu sắc đơn giản, cần tìm hiểu thêm về phối màu.",
      ],
      MAIN_QUALITIES: [
        "Em ngoan ngoãn, có ý thức học tập, cần chăm chỉ sáng tạo hơn.",
        "Em có trách nhiệm với bài học, cần yêu thích mĩ thuật hơn.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần hoàn thành sản phẩm mĩ thuật đúng thời gian, cố gắng vẽ theo hướng dẫn.",
        "Em chưa hoàn thành được sản phẩm theo yêu cầu, cần luyện tập thêm ở nhà.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần mạnh dạn tham gia các hoạt động sáng tạo cùng các bạn.",
        "Em cần rèn kỹ năng hợp tác và chia sẻ khi làm sản phẩm nhóm.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần rèn kỹ năng vẽ và tô màu cơ bản, tập quan sát sự vật xung quanh.",
        "Em cần được hỗ trợ thêm về kỹ năng sử dụng chất liệu và dụng cụ vẽ.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ hơn, hoàn thành sản phẩm mĩ thuật đúng hạn.",
        "Em cần có trách nhiệm hơn với bài học và trân trọng sản phẩm của mình.",
      ],
    },
  },
  "Hoạt động trải nghiệm": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em tích cực tham gia các hoạt động trải nghiệm, thể hiện vai trò tốt trong nhóm.",
        "Em hào hứng với các chủ đề trải nghiệm, biết vận dụng kiến thức vào thực tế.",
      ],
      GENERAL_COMPETENCY: [
        "Em hợp tác rất tốt với bạn bè, biết tổ chức và điều phối hoạt động nhóm.",
        "Em giao tiếp tự tin, biết chia sẻ trải nghiệm và lắng nghe ý kiến của bạn.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có kỹ năng thích ứng tốt, biết giải quyết vấn đề trong tình huống thực tế.",
        "Em biết tự phục vụ bản thân, tham gia tốt các hoạt động cộng đồng.",
      ],
      MAIN_QUALITIES: [
        "Em chăm chỉ, trách nhiệm, nhân hậu và biết quan tâm đến mọi người.",
        "Em yêu quê hương, trung thực và tích cực đóng góp cho tập thể lớp.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em tham gia các hoạt động trải nghiệm đầy đủ, cần tích cực hơn khi thực hành.",
        "Em hoàn thành nhiệm vụ được giao, cần chủ động hơn khi tham gia hoạt động.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác với bạn trong nhóm, cần mạnh dạn chia sẻ ý kiến hơn.",
        "Em có ý thức tham gia, cần rèn kỹ năng giao tiếp và tổ chức hoạt động.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em biết tự phục vụ bản thân ở mức cơ bản, cần rèn thêm kỹ năng sống.",
        "Em tham gia hoạt động cộng đồng khi được yêu cầu, cần chủ động hơn.",
      ],
      MAIN_QUALITIES: [
        "Em ngoan ngoãn, lễ phép, cần tích cực hơn trong các hoạt động tập thể.",
        "Em có ý thức trách nhiệm, cần chăm chỉ và chủ động hơn.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần tích cực tham gia các hoạt động trải nghiệm và thực hành theo hướng dẫn.",
        "Em chưa hoàn thành nhiệm vụ được giao, cần cố gắng tham gia đầy đủ hơn.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần rèn kỹ năng hợp tác, mạnh dạn giao tiếp với bạn bè và thầy cô.",
        "Em cần tập tổ chức hoạt động cá nhân, biết quản lý thời gian của mình.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần rèn các kỹ năng tự phục vụ bản thân và thích ứng với môi trường.",
        "Em cần được hỗ trợ thêm về kỹ năng giải quyết vấn đề trong thực tế.",
      ],
      MAIN_QUALITIES: [
        "Em cần có trách nhiệm hơn khi tham gia hoạt động tập thể.",
        "Em cần chăm chỉ hơn, biết giúp đỡ bạn bè và lễ phép với thầy cô.",
      ],
    },
  },
  "Giáo dục thể chất": {
    GOOD: {
      SUBJECT_ACTIVITY: [
        "Em thực hiện tốt các bài tập thể dục, tích cực tham gia trò chơi vận động.",
        "Em có thể lực tốt, động tác chính xác và hoàn thành xuất sắc các bài tập.",
      ],
      GENERAL_COMPETENCY: [
        "Em tự giác tập luyện, biết hợp tác và thi đấu fair play cùng các bạn.",
        "Em giao tiếp vui vẻ, biết tổ chức trò chơi và khuyến khích bạn bè tham gia.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em có kỹ năng vận động tốt, biết thực hiện đúng kỹ thuật các bài tập.",
        "Em phát triển thể chất toàn diện, biết vận dụng kỹ năng vào trò chơi.",
      ],
      MAIN_QUALITIES: [
        "Em chăm chỉ tập luyện, trung thực trong thi đấu và có tinh thần đồng đội.",
        "Em yêu thích thể dục thể thao, luôn có trách nhiệm khi tham gia hoạt động.",
      ],
    },
    COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em thực hiện được các bài tập cơ bản, cần cố gắng hơn về kỹ thuật động tác.",
        "Em tham gia các hoạt động thể chất đầy đủ, cần tích cực tập luyện hơn.",
      ],
      GENERAL_COMPETENCY: [
        "Em biết hợp tác khi chơi trò chơi vận động, cần tự giác tập luyện hơn.",
        "Em có ý thức tham gia, cần rèn thêm tinh thần fair play khi thi đấu.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em thực hiện được kỹ thuật cơ bản, cần rèn luyện để nâng cao thể lực.",
        "Em biết vận động ở mức cơ bản, cần cải thiện sự khéo léo và nhanh nhẹn.",
      ],
      MAIN_QUALITIES: [
        "Em ngoan ngoãn, có ý thức, cần chăm chỉ tập luyện thể dục hơn.",
        "Em trung thực khi thi đấu, cần tích cực tham gia hoạt động thể chất.",
      ],
    },
    NOT_COMPLETED: {
      SUBJECT_ACTIVITY: [
        "Em cần tích cực tập luyện thể dục, thực hiện đúng động tác theo hướng dẫn.",
        "Em chưa hoàn thành các bài tập cơ bản, cần rèn luyện thể lực thường xuyên.",
      ],
      GENERAL_COMPETENCY: [
        "Em cần mạnh dạn tham gia các trò chơi vận động cùng các bạn.",
        "Em cần rèn kỹ năng hợp tác và tuân thủ luật chơi trong hoạt động thể chất.",
      ],
      SPECIFIC_COMPETENCY: [
        "Em cần rèn luyện thể lực và kỹ thuật vận động cơ bản hàng ngày.",
        "Em cần được hỗ trợ thêm về kỹ năng phối hợp vận động.",
      ],
      MAIN_QUALITIES: [
        "Em cần chăm chỉ tập luyện thể dục mỗi ngày để nâng cao sức khỏe.",
        "Em cần có trách nhiệm hơn khi tham gia hoạt động thể dục thể thao.",
      ],
    },
  },
};

async function main() {
  console.log("🌱 Seeding database...");

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    console.log("Clearing existing data...");
    await tx.commentLibrary.deleteMany();
    await tx.student.deleteMany();

    console.log("Seeding students...");
    await tx.student.createMany({ data: students });

    console.log("Seeding comment library...");
    const commentRecords: {
      mode: string;
      subject: string;
      level: string;
      category: string;
      content: string;
    }[] = [];

    for (const subject of SUBJECTS) {
      const subjectComments = commentTemplates[subject];
      for (const level of LEVELS) {
        for (const category of CATEGORIES) {
          const contents = subjectComments[level][category];
          for (const content of contents) {
            commentRecords.push({
              mode: "REGULAR",
              subject,
              level,
              category,
              content,
            });
          }
        }
      }
    }

    await tx.commentLibrary.createMany({ data: commentRecords });
    console.log(`  Created ${commentRecords.length} comment library entries.`);
  });

  console.log("✅ Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
