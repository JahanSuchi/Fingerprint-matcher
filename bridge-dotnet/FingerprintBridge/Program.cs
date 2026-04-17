using System.Runtime.InteropServices;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddProblemDetails();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.MapPost("/api/capture", () =>
{
    int rc = FutronicNative.FTRInitialize();
    if (rc != FutronicNative.FTR_RETCODE_OK)
        return Results.Problem($"FTRInitialize failed: {rc}");

    try
    {
        FutronicNative.FTRSetParam(FutronicNative.FTR_PARAM_CB_FRAME_SOURCE, (UIntPtr)FutronicNative.FSD_FUTRONIC_USB);
        FutronicNative.FTRGetParam(FutronicNative.FTR_PARAM_IMAGE_WIDTH, out uint width);
        FutronicNative.FTRGetParam(FutronicNative.FTR_PARAM_IMAGE_HEIGHT, out uint height);
        FutronicNative.FTRGetParam(FutronicNative.FTR_PARAM_IMAGE_SIZE, out uint size);

        IntPtr buffer = Marshal.AllocHGlobal((int)size);
        try
        {
            int rcCap = FutronicNative.FTRCaptureFrame(IntPtr.Zero, buffer);
            if (rcCap != FutronicNative.FTR_RETCODE_OK)
                return Results.Problem($"FTRCaptureFrame failed: {rcCap}");

            byte[] managed = new byte[size];
            Marshal.Copy(buffer, managed, 0, (int)size);

            return Results.Ok(new CaptureResult(managed, (int)width, (int)height, (int)size));
        }
        finally
        {
            Marshal.FreeHGlobal(buffer);
        }
    }
    finally
    {
        FutronicNative.FTRTerminate();
    }
});


app.Run();

// Simple DTO for capture
record CaptureResult(byte[] Image, int Width, int Height, int Size);

// Minimal P/Invoke surface, to be expanded per SDK
static class FutronicNative
{
    private const string DllName = "ftrapi.dll"; 

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRInitialize();

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern void FTRTerminate();

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRSetParam(uint param, UIntPtr value);

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRSetParam(uint param, IntPtr value);

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRGetParam(uint param, out uint value);

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRCaptureFrame(IntPtr userContext, IntPtr frameBuffer);

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTREnroll(IntPtr userContext, uint purpose, ref FTR_DATA template);

    [DllImport(DllName, CallingConvention = CallingConvention.StdCall)]
    public static extern int FTRVerify(IntPtr userContext, ref FTR_DATA pTemplate, out int pResult, out uint pFARVerify);

    [StructLayout(LayoutKind.Sequential)]
    public struct FTR_DATA
    {
        public IntPtr pData;
        public uint dwSize;
    }

    // Constants (partial)
    public const uint FTR_RETCODE_OK = 0;
    public const uint FTR_PARAM_IMAGE_WIDTH = 1;
    public const uint FTR_PARAM_IMAGE_HEIGHT = 2;
    public const uint FTR_PARAM_IMAGE_SIZE = 3;
    public const uint FTR_PARAM_CB_FRAME_SOURCE = 4;
    public const uint FSD_FUTRONIC_USB = 1;
    public const uint FTR_PARAM_MAX_TEMPLATE_SIZE = 7;
    public const uint FTR_PARAM_MAX_MODELS = 12;
    public const uint FTR_PARAM_CB_CONTROL = 5;
    public const uint FTR_PURPOSE_ENROLL = 0;

    // Callback types and constants (partial)
    [UnmanagedFunctionPointer(CallingConvention.StdCall)]
    public delegate void FTR_CB_STATE_CONTROL(
        IntPtr context, uint stateMask, ref int pResponse, uint signal, IntPtr pBitmap);

    public const int FTR_CONTINUE = 1;
    private static FTR_CB_STATE_CONTROL? _cb;

    public static void InstallDefaultCallback()
    {
        _cb = (IntPtr context, uint stateMask, ref int pResponse, uint signal, IntPtr pBitmap) =>
        {
            pResponse = FTR_CONTINUE;
        };
        IntPtr cbPtr = Marshal.GetFunctionPointerForDelegate(_cb);
        FTRSetParam(FTR_PARAM_CB_CONTROL, cbPtr);
    }
}
