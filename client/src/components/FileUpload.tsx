import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Trash2, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

interface UploadedFile {
  name: string;
  size: number;
  path?: string;
  status: "uploading" | "success" | "error";
  progress: number;
}

interface FileUploadProps {
  onFilesChange?: (files: string[]) => void;
  maxFiles?: number;
  accept?: string;
}

export default function FileUpload({ onFilesChange, maxFiles = 5, accept = ".pdf,.doc,.docx,.xls,.xlsx" }: FileUploadProps) {
  const { toast } = useToast();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // 检查文件数量限制
    if (uploadedFiles.length + files.length > maxFiles) {
      toast({
        title: "文件数量超限",
        description: `最多只能上传 ${maxFiles} 个文件`,
        variant: "destructive"
      });
      return;
    }

    // 检查文件大小（10MB限制）
    const maxSize = 10 * 1024 * 1024;
    for (let i = 0; i < files.length; i++) {
      if (files[i].size > maxSize) {
        toast({
          title: "文件过大",
          description: `文件 "${files[i].name}" 超过10MB限制`,
          variant: "destructive"
        });
        return;
      }
    }

    // 开始上传
    setIsUploading(true);
    const newFiles: UploadedFile[] = Array.from(files).map(file => ({
      name: file.name,
      size: file.size,
      status: "uploading" as const,
      progress: 0
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);

    // 逐个上传文件
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileIndex = uploadedFiles.length + i;

      try {
        // 1. 获取上传URL
        const uploadUrlResponse = await fetch("/api/objects/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" }
        });

        if (!uploadUrlResponse.ok) {
          const error = await uploadUrlResponse.json();
          throw new Error(error.error || "获取上传URL失败");
        }

        const { uploadURL } = await uploadUrlResponse.json();

        // 2. 上传文件到对象存储
        updateFileProgress(fileIndex, 10);

        const uploadResponse = await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: {
            "Content-Type": file.type || "application/octet-stream"
          }
        });

        if (!uploadResponse.ok) {
          throw new Error("文件上传失败");
        }

        updateFileProgress(fileIndex, 50);

        // 3. 设置ACL策略
        const documentUrl = uploadResponse.url.split('?')[0]; // 去掉查询参数
        const aclResponse = await fetch("/api/documents", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentURL: documentUrl })
        });

        if (!aclResponse.ok) {
          const error = await aclResponse.json();
          throw new Error(error.error || "设置文件权限失败");
        }

        const { objectPath } = await aclResponse.json();

        updateFileProgress(fileIndex, 100);
        updateFileStatus(fileIndex, "success", objectPath);

      } catch (error) {
        console.error(`上传文件 ${file.name} 失败:`, error);
        updateFileStatus(fileIndex, "error");
        toast({
          title: "上传失败",
          description: error instanceof Error ? error.message : `文件 "${file.name}" 上传失败`,
          variant: "destructive"
        });
      }
    }

    setIsUploading(false);

    // 通知父组件文件变化
    if (onFilesChange) {
      const successfulFiles = uploadedFiles
        .filter(f => f.status === "success" && f.path)
        .map(f => f.path!);
      onFilesChange(successfulFiles);
    }

    // 清空input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const updateFileProgress = (index: number, progress: number) => {
    setUploadedFiles(prev => 
      prev.map((file, i) => 
        i === index ? { ...file, progress } : file
      )
    );
  };

  const updateFileStatus = (index: number, status: "success" | "error", path?: string) => {
    setUploadedFiles(prev => 
      prev.map((file, i) => 
        i === index ? { ...file, status, path } : file
      )
    );
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    
    // 更新父组件
    if (onFilesChange) {
      const remainingFiles = uploadedFiles
        .filter((_, i) => i !== index)
        .filter(f => f.status === "success" && f.path)
        .map(f => f.path!);
      onFilesChange(remainingFiles);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={accept}
          onChange={handleFileSelect}
          className="hidden"
          disabled={isUploading || uploadedFiles.length >= maxFiles}
          data-testid="input-file-upload"
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || uploadedFiles.length >= maxFiles}
          data-testid="button-select-files"
        >
          <Upload className="h-4 w-4 mr-2" />
          选择文件
        </Button>
        <span className="text-sm text-muted-foreground">
          已上传 {uploadedFiles.filter(f => f.status === "success").length} / {maxFiles} 个文件
        </span>
      </div>

      {uploadedFiles.length > 0 && (
        <div className="space-y-2" data-testid="list-uploaded-files">
          {uploadedFiles.map((file, index) => (
            <div
              key={index}
              className="flex items-center gap-3 p-3 border rounded-md bg-card"
              data-testid={`file-item-${index}`}
            >
              <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  {file.status === "uploading" && (
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  )}
                  {file.status === "success" && (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  )}
                  {file.status === "error" && (
                    <AlertCircle className="h-3 w-3 text-destructive" />
                  )}
                </div>
                
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {formatFileSize(file.size)}
                  </Badge>
                  {file.status === "uploading" && (
                    <div className="flex-1">
                      <Progress value={file.progress} className="h-1" />
                    </div>
                  )}
                  {file.status === "success" && (
                    <span className="text-xs text-green-600">上传成功</span>
                  )}
                  {file.status === "error" && (
                    <span className="text-xs text-destructive">上传失败</span>
                  )}
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeFile(index)}
                disabled={file.status === "uploading"}
                data-testid={`button-remove-file-${index}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        支持格式：PDF, Word, Excel 文档，单个文件最大10MB
      </p>
    </div>
  );
}
